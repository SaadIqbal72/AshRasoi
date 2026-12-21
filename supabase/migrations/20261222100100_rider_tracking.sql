-- Live rider tracking, like Foodpanda:
--  1. The rider opens /rider on their phone and signs in (staff with the role "rider").
--  2. They take an order. While they ride, the phone sends its GPS position every few seconds (rider_update_location).
--  3. The guest's tracking page asks for the latest position every 5 seconds (get_rider_location) and moves the rider on the map.
-- Only the last position per order is kept. Positions older than 2 minutes count as "signal lost".

alter table public.branches add column if not exists lat double precision, add column if not exists lng double precision;
alter table public.orders
  add column if not exists rider_id uuid references auth.users on delete set null,
  add column if not exists dropoff_lat double precision check (dropoff_lat between -90 and 90),
  add column if not exists dropoff_lng double precision check (dropoff_lng between -180 and 180);
create index if not exists orders_rider_idx on public.orders (rider_id) where rider_id is not null;

create table public.rider_positions (
  order_id uuid primary key references public.orders on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  rider_id uuid not null references auth.users on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  heading real check (heading between 0 and 360),
  speed real check (speed >= 0),
  accuracy real check (accuracy >= 0),
  updated_at timestamptz not null default now()
);
alter table public.rider_positions enable row level security;
grant select on public.rider_positions to authenticated;
create policy "staff see their restaurant" on public.rider_positions for select to authenticated using (private.has_role(restaurant_id));

-- branch locations (approximate, Lahore)
update public.branches set lat = v.lat, lng = v.lng from (values
  ('gulberg', 31.5161, 74.3511), ('dha-phase-5', 31.4627, 74.4093), ('johar-town', 31.4697, 74.2728)
) v(slug, lat, lng) where branches.slug = v.slug and branches.lat is null;

-- the guest can share where they are at checkout, so the map and the rider know the drop-off point
create function public.set_order_dropoff(p_restaurant text, p_order_no bigint, p_phone_last4 text, p_lat double precision, p_lng double precision) returns void
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := private.web_order_id(p_restaurant, p_order_no, p_phone_last4);
begin
  if v_id is null then raise exception 'Order not found' using errcode = 'P0002'; end if;
  update public.orders set dropoff_lat = p_lat, dropoff_lng = p_lng where id = v_id and service = 'delivery';
end $$;

-- rider: delivery orders ready to take, and the ones they already have
create function public.rider_orders(p_restaurant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('order_no', o.order_no, 'status', o.status, 'name', o.customer_name, 'phone', o.customer_phone,
      'address', o.address, 'rider_note', o.rider_note, 'total', o.total, 'payment', o.payment, 'payment_status', o.payment_status,
      'dropoff_lat', o.dropoff_lat, 'dropoff_lng', o.dropoff_lng, 'mine', o.rider_id = auth.uid(), 'placed_at', o.placed_at) order by o.placed_at), '[]')
  from public.orders o join public.restaurants r on r.id = o.restaurant_id
  where r.slug = p_restaurant and private.has_role(r.id, array['rider','owner','manager']::public.staff_role[])
    and o.service = 'delivery' and o.status not in ('delivered', 'served', 'cancelled')
    and (o.rider_id is null or o.rider_id = auth.uid()) and o.placed_at > now() - interval '12 hours';
$$;

create function public.rider_take_order(p_restaurant text, p_order_no bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders; v_name text; v_phone text;
begin
  select o.* into v_order from public.orders o join public.restaurants r on r.id = o.restaurant_id
  where r.slug = p_restaurant and o.order_no = p_order_no and o.service = 'delivery' for update;
  if v_order.id is null then raise exception 'Order not found' using errcode = 'P0002'; end if;
  if not private.has_role(v_order.restaurant_id, array['rider','owner','manager']::public.staff_role[]) then raise exception 'Riders only' using errcode = '42501'; end if;
  if v_order.rider_id is not null and v_order.rider_id <> auth.uid() then raise exception 'Another rider has this order' using errcode = '23505'; end if;
  if (v_order.payment in ('card', 'wallet') and v_order.payment_status <> 'paid') then raise exception 'This order is not paid yet' using errcode = '22023'; end if;
  select s.full_name into v_name from public.staff s where s.user_id = auth.uid() and s.restaurant_id = v_order.restaurant_id;
  select p.phone into v_phone from public.profiles p where p.id = auth.uid();
  update public.orders set rider_id = auth.uid(), rider_name = coalesce(v_name, 'Rider'), rider_phone = nullif(v_phone, ''), status = 'on_the_way' where id = v_order.id;
end $$;

create function public.rider_update_location(p_restaurant text, p_order_no bigint, p_lat double precision, p_lng double precision,
  p_heading real default null, p_speed real default null, p_accuracy real default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  select o.* into v_order from public.orders o join public.restaurants r on r.id = o.restaurant_id where r.slug = p_restaurant and o.order_no = p_order_no;
  if v_order.id is null or v_order.rider_id is distinct from auth.uid() then raise exception 'This is not your order' using errcode = '42501'; end if;
  if v_order.status <> 'on_the_way' then return; end if;
  insert into public.rider_positions (order_id, restaurant_id, rider_id, lat, lng, heading, speed, accuracy, updated_at)
  values (v_order.id, v_order.restaurant_id, auth.uid(), p_lat, p_lng, p_heading, p_speed, p_accuracy, now())
  on conflict (order_id) do update set lat = excluded.lat, lng = excluded.lng, heading = excluded.heading, speed = excluded.speed,
    accuracy = excluded.accuracy, updated_at = now(), rider_id = excluded.rider_id;
end $$;

create function public.rider_delivered(p_restaurant text, p_order_no bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  select o.* into v_order from public.orders o join public.restaurants r on r.id = o.restaurant_id where r.slug = p_restaurant and o.order_no = p_order_no;
  if v_order.id is null or v_order.rider_id is distinct from auth.uid() then raise exception 'This is not your order' using errcode = '42501'; end if;
  update public.orders set status = 'delivered', payment_status = case when payment = 'cod' then 'paid' else payment_status end where id = v_order.id;
  delete from public.rider_positions where order_id = v_order.id;
end $$;

-- guest: where is my rider? Needs the last 4 phone digits (or the signed-in owner).
create function public.get_rider_location(p_restaurant text, p_order_no bigint, p_phone_last4 text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'status', o.status, 'rider_name', o.rider_name,
    'kitchen', jsonb_build_object('lat', b.lat, 'lng', b.lng),
    'dropoff', case when o.dropoff_lat is not null then jsonb_build_object('lat', o.dropoff_lat, 'lng', o.dropoff_lng) end,
    'rider', case when p.order_id is not null then jsonb_build_object('lat', p.lat, 'lng', p.lng, 'heading', p.heading, 'speed', p.speed,
                'updated_at', p.updated_at, 'fresh', p.updated_at > now() - interval '2 minutes') end)
  from public.orders o join public.branches b on b.id = o.branch_id left join public.rider_positions p on p.order_id = o.id
  where o.id = private.web_order_id(p_restaurant, p_order_no, p_phone_last4);
$$;

revoke all on function public.set_order_dropoff, public.rider_orders, public.rider_take_order, public.rider_update_location, public.rider_delivered, public.get_rider_location from public;
grant execute on function public.set_order_dropoff, public.get_rider_location to anon, authenticated;
grant execute on function public.rider_orders, public.rider_take_order, public.rider_update_location, public.rider_delivered to authenticated;
revoke execute on function public.rider_orders, public.rider_take_order, public.rider_update_location, public.rider_delivered from anon;

-- the dashboard can watch rider positions live
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.rider_positions;
  end if;
end $$;
