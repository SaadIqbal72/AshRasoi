-- Website part 2: online orders, order tracking, guest accounts, messages and discount codes.
-- Visitors only call the security definer functions below. Guests see only their own rows.

-- ---------- restaurant settings used for the bill
alter table public.restaurants
  add column if not exists delivery_fee numeric(10,2) not null default 150 check (delivery_fee >= 0),
  add column if not exists tax_rate numeric(5,4) not null default 0.16 check (tax_rate between 0 and 1);

-- ---------- menu: what the website needs on top of the ordering app
alter table public.menu_items
  add column if not exists slug text,
  add column if not exists large_image_url text,
  add column if not exists back_at text;
create unique index if not exists menu_items_restaurant_slug_key on public.menu_items (restaurant_id, slug);

-- ---------- discount codes
create table public.discount_codes (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  code text not null check (code = upper(code) and length(code) between 3 and 20),
  percent numeric(5,2) not null check (percent > 0 and percent <= 100),
  is_active boolean not null default true,
  valid_until timestamptz,
  unique (restaurant_id, code)
);

-- ---------- guest accounts (Supabase Auth users who order on the website)
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '' check (length(full_name) <= 80),
  phone text not null default '' check (length(phone) <= 20),
  created_at timestamptz not null default now()
);
create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  label text not null check (length(label) between 1 and 30),
  line text not null check (length(line) between 3 and 200),
  icon text not null default 'home' check (icon in ('home', 'office')),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.customer_addresses (user_id);

alter table public.profiles enable row level security;
alter table public.customer_addresses enable row level security;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.customer_addresses to authenticated;
create policy "guests read their profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "guests edit their profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "guests manage their addresses" on public.customer_addresses for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- a profile is made for every new account, from the name and phone given at sign up
create function private.make_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 80), left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 20))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger make_profile after insert on auth.users for each row execute function private.make_profile();

-- ---------- orders: website orders have no table visit, they have a customer instead
alter table public.orders alter column session_id drop not null;
alter table public.orders
  add column if not exists service public.service_mode not null default 'dine_in',
  add column if not exists channel public.booking_channel not null default 'qr_table',
  add column if not exists customer_id uuid references auth.users on delete set null,
  add column if not exists customer_name text,
  add column if not exists customer_phone text,
  add column if not exists customer_email text,
  add column if not exists address text,
  add column if not exists rider_note text,
  add column if not exists table_no integer,
  add column if not exists scheduled_for timestamptz,
  add column if not exists payment public.web_payment,
  add column if not exists discount_code text,
  add column if not exists dishes_total numeric(10,2) not null default 0,
  add column if not exists discount numeric(10,2) not null default 0,
  add column if not exists delivery_fee numeric(10,2) not null default 0,
  add column if not exists tax numeric(10,2) not null default 0,
  add column if not exists rider_name text,
  add column if not exists rider_phone text;
alter table public.orders add constraint orders_has_guest check (session_id is not null or customer_phone is not null);
create unique index if not exists orders_web_request_key on public.orders (restaurant_id, request_id) where session_id is null;
create index if not exists orders_customer_idx on public.orders (customer_id);

-- ---------- reservations: link to the account when the guest is signed in
alter table public.reservations add column if not exists customer_id uuid references auth.users on delete set null default auth.uid();
create index if not exists reservations_customer_idx on public.reservations (customer_id);

-- ---------- messages from the contact page, event enquiries and the waiting list
create table public.guest_messages (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid references public.branches on delete set null,
  kind public.message_kind not null,
  name text not null default '' check (length(name) <= 80),
  phone text not null check (phone ~ '^[0-9 +()-]{7,20}$'),
  message text not null default '' check (length(message) <= 1000),
  reference text check (length(reference) <= 30),
  details jsonb not null default '{}',
  is_handled boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.guest_messages (restaurant_id, is_handled, created_at desc);

do $$
declare r text;
begin
  foreach r in array array['discount_codes', 'guest_messages'] loop
    execute format('alter table public.%I enable row level security', r);
    execute format('grant select, insert, update, delete on public.%I to authenticated', r);
    execute format('create policy "staff see their restaurant" on public.%I for select to authenticated using (private.has_role(restaurant_id))', r);
    execute format($f$create policy "managers edit" on public.%I for all to authenticated
      using (private.has_role(restaurant_id, array['owner','manager']::public.staff_role[]))
      with check (private.has_role(restaurant_id, array['owner','manager']::public.staff_role[]))$f$, r);
  end loop;
end $$;
-- the cashier marks messages as handled
create policy "staff handle messages" on public.guest_messages for update to authenticated
  using (private.has_role(restaurant_id)) with check (private.has_role(restaurant_id));

-- ---------- the full menu with sizes and extras
create function public.get_menu_web(p_restaurant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with x as (select id from public.restaurants where slug = p_restaurant and is_active)
  select jsonb_build_object(
    'categories', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.sort)
                   from public.menu_categories c, x where c.restaurant_id = x.id
                   and exists (select 1 from public.menu_items m where m.category_id = c.id)), '[]'),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'slug', m.slug, 'name', m.name, 'short', m.short_description, 'description', m.description, 'price', m.price,
        'image_url', m.image_url, 'large_image_url', m.large_image_url, 'category_id', m.category_id, 'is_popular', m.is_popular,
        'is_spicy', m.is_spicy, 'is_vegetarian', m.is_vegetarian, 'is_available', m.is_available, 'back_at', m.back_at, 'minutes', m.prep_minutes,
        'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'required', g.is_required,
            'options', (select jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'price', o.price_change) order by o.sort) from public.item_options o where o.group_id = g.id))
          order by g.sort) from public.item_option_groups g where g.menu_item_id = m.id), '[]')
      ) order by m.sort, m.name) from public.menu_items m, x where m.restaurant_id = x.id and m.slug is not null), '[]')
  );
$$;

-- ---------- place an online order. Prices always come from the menu, never from the browser.
create function public.place_web_order(
  p_restaurant text, p_branch text, p_request_id uuid, p_service public.service_mode, p_items jsonb,
  p_name text, p_phone text, p_payment public.web_payment, p_email text default null, p_address text default null,
  p_rider_note text default null, p_table_no integer default null, p_scheduled_for timestamptz default null,
  p_code text default null, p_channel public.booking_channel default 'website')
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_branch public.branches; v_rest public.restaurants; v_item public.menu_items;
  v_order uuid; v_no bigint; v_line jsonb; v_qty integer; v_unit numeric; v_opts text; v_note text;
  v_dishes numeric := 0; v_pct numeric := 0; v_disc numeric; v_fee numeric; v_tax numeric; v_code text;
  v_mins integer := 0; v_eta integer;
begin
  select r.* into v_rest from public.restaurants r where r.slug = p_restaurant and r.is_active;
  select b.* into v_branch from public.branches b where b.restaurant_id = v_rest.id and b.slug = p_branch;
  if v_branch.id is null then raise exception 'Branch not found' using errcode = 'P0002'; end if;

  -- the same tap twice gives the same order back
  select o.order_no into v_no from public.orders o where o.restaurant_id = v_rest.id and o.request_id = p_request_id and o.session_id is null;
  if v_no is not null then return jsonb_build_object('order_no', v_no); end if;

  if length(trim(coalesce(p_name, ''))) < 2 then raise exception 'Add your name' using errcode = '22023'; end if;
  if coalesce(p_phone, '') !~ '^[0-9 +()-]{7,20}$' then raise exception 'Check the phone number' using errcode = '22023'; end if;
  if p_service = 'delivery' and length(trim(coalesce(p_address, ''))) < 3 then raise exception 'Add the delivery address' using errcode = '22023'; end if;
  if p_service = 'dine_in' and p_payment = 'cod' then raise exception 'Pick a way to pay at the table' using errcode = '22023'; end if;
  if p_service <> 'dine_in' and p_payment = 'pay_at_table' then raise exception 'Pick a way to pay' using errcode = '22023'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 40 then
    raise exception 'Your order is empty' using errcode = '22023';
  end if;

  insert into public.orders (restaurant_id, branch_id, session_id, request_id, note, service, channel, customer_id, customer_name, customer_phone,
                             customer_email, address, rider_note, table_no, scheduled_for, payment)
  values (v_rest.id, v_branch.id, null, p_request_id, '', p_service, p_channel, auth.uid(), trim(p_name), trim(p_phone),
          nullif(trim(coalesce(p_email, '')), ''), nullif(trim(coalesce(p_address, '')), ''), left(nullif(trim(coalesce(p_rider_note, '')), ''), 200),
          p_table_no, p_scheduled_for, p_payment)
  returning id, order_no into v_order, v_no;

  for v_line in select * from jsonb_array_elements(p_items) loop
    select m.* into v_item from public.menu_items m where m.restaurant_id = v_rest.id and m.slug = v_line ->> 'slug';
    if v_item.id is null or not v_item.is_available then
      raise exception '% is not available right now', coalesce(v_item.name, 'A dish') using errcode = '22023';
    end if;
    v_qty := greatest(1, least(20, coalesce((v_line ->> 'quantity')::integer, 1)));
    -- chosen options must belong to this dish. A required group with nothing chosen takes its first option.
    with chosen as (
      select o.id, o.name, o.price_change, g.sort gs, o.sort os from public.item_options o join public.item_option_groups g on g.id = o.group_id
      where g.menu_item_id = v_item.id and o.id::text in (select jsonb_array_elements_text(coalesce(v_line -> 'options', '[]')))
      union
      select o.id, o.name, o.price_change, g.sort, o.sort from public.item_option_groups g
      join lateral (select * from public.item_options o2 where o2.group_id = g.id order by o2.sort limit 1) o on true
      where g.menu_item_id = v_item.id and g.is_required
        and not exists (select 1 from public.item_options o3 where o3.group_id = g.id and o3.id::text in (select jsonb_array_elements_text(coalesce(v_line -> 'options', '[]'))))
    )
    select coalesce(sum(price_change), 0), coalesce(string_agg(name, ', ' order by gs, os), '') into v_unit, v_opts from chosen;
    v_unit := v_item.price + v_unit;
    v_note := left(nullif(trim(coalesce(v_line ->> 'note', '')), ''), 120);
    if v_note is not null then v_opts := concat_ws(', ', nullif(v_opts, ''), 'note: ' || v_note); end if;
    insert into public.order_items (order_id, restaurant_id, menu_item_id, name, options, quantity, unit_price)
    values (v_order, v_rest.id, v_item.id, v_item.name, v_opts, v_qty, v_unit);
    v_dishes := v_dishes + v_unit * v_qty;
    v_mins := greatest(v_mins, v_item.prep_minutes);
  end loop;

  if p_code is not null and trim(p_code) <> '' then
    select d.code, d.percent into v_code, v_pct from public.discount_codes d
    where d.restaurant_id = v_rest.id and d.code = upper(trim(p_code)) and d.is_active and (d.valid_until is null or d.valid_until > now());
  end if;
  v_disc := round(v_dishes * coalesce(v_pct, 0) / 100);
  v_fee := case when p_service = 'delivery' then v_rest.delivery_fee else 0 end;
  v_tax := round((v_dishes - v_disc) * v_rest.tax_rate);
  v_eta := case p_service when 'delivery' then v_mins + 20 when 'pickup' then v_mins + 5 else v_mins end;

  update public.orders set dishes_total = v_dishes, discount = v_disc, delivery_fee = v_fee, tax = v_tax,
    total = v_dishes - v_disc + v_fee + v_tax, discount_code = case when v_disc > 0 then v_code end, estimated_minutes = v_eta
  where id = v_order;
  return jsonb_build_object('order_no', v_no);
end $$;

-- ---------- one order, for the order page and tracking. Needs the last 4 digits of the phone, or the signed-in owner.
create function public.get_web_order(p_restaurant text, p_order_no bigint, p_phone_last4 text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_no', o.order_no, 'branch', b.name, 'service', o.service, 'status', o.status, 'channel', o.channel, 'payment', o.payment,
    'name', o.customer_name, 'phone', o.customer_phone, 'email', o.customer_email, 'address', o.address, 'rider_note', o.rider_note,
    'placed_at', o.placed_at, 'scheduled_for', o.scheduled_for, 'estimated_minutes', o.estimated_minutes, 'code', o.discount_code,
    'dishes', o.dishes_total, 'discount', o.discount, 'delivery', o.delivery_fee, 'tax', o.tax, 'total', o.total,
    'rider_name', o.rider_name, 'rider_phone', o.rider_phone,
    'lines', (select jsonb_agg(jsonb_build_object('name', i.name, 'options', i.options, 'quantity', i.quantity, 'unit_price', i.unit_price,
                'slug', m.slug, 'image_url', m.image_url) order by i.name) from public.order_items i left join public.menu_items m on m.id = i.menu_item_id where i.order_id = o.id),
    'events', (select jsonb_agg(jsonb_build_object('status', e.status, 'at', e.at) order by e.at) from public.order_events e where e.order_id = o.id)
  )
  from public.orders o join public.restaurants r on r.id = o.restaurant_id join public.branches b on b.id = o.branch_id
  where r.slug = p_restaurant and o.order_no = p_order_no and o.session_id is null
    and ((p_phone_last4 is not null and length(p_phone_last4) = 4 and right(regexp_replace(o.customer_phone, '\D', '', 'g'), 4) = p_phone_last4)
         or (o.customer_id is not null and o.customer_id = auth.uid()));
$$;

-- ---------- one booking, for the "table is yours" page
create function public.get_reservation(p_restaurant text, p_booking_no bigint, p_phone_last4 text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('booking_no', v.booking_no, 'branch', b.name, 'table_no', t.number, 'area', t.area, 'floor', f.name,
    'starts_at', v.starts_at, 'hold_minutes', v.hold_minutes, 'party_size', v.party_size, 'name', v.guest_name, 'phone', v.guest_phone,
    'email', v.guest_email, 'occasion', v.occasion, 'notes', v.notes, 'status', v.status, 'channel', v.channel)
  from public.reservations v join public.restaurants r on r.id = v.restaurant_id join public.branches b on b.id = v.branch_id
  join public.dining_tables t on t.id = v.table_id left join public.floors f on f.id = t.floor_id
  where r.slug = p_restaurant and v.booking_no = p_booking_no
    and ((p_phone_last4 is not null and length(p_phone_last4) = 4 and right(regexp_replace(v.guest_phone, '\D', '', 'g'), 4) = p_phone_last4)
         or (v.customer_id is not null and v.customer_id = auth.uid()));
$$;

-- ---------- the signed-in guest's orders and bookings
create function public.get_my_account(p_restaurant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'orders', coalesce((select jsonb_agg(jsonb_build_object('order_no', o.order_no, 'status', o.status, 'service', o.service, 'channel', o.channel,
        'payment', o.payment, 'placed_at', o.placed_at, 'total', o.total, 'phone', o.customer_phone,
        'items', (select string_agg(case when i.quantity > 1 then i.quantity || ' ' || lower(i.name) else i.name end, ', ') from public.order_items i where i.order_id = o.id))
      order by o.placed_at desc) from public.orders o join public.restaurants r on r.id = o.restaurant_id
      where r.slug = p_restaurant and o.customer_id = auth.uid()), '[]'),
    'bookings', coalesce((select jsonb_agg(jsonb_build_object('booking_no', v.booking_no, 'table_no', t.number, 'area', t.area, 'branch', b.name,
        'starts_at', v.starts_at, 'party_size', v.party_size, 'status', v.status, 'phone', v.guest_phone) order by v.starts_at desc)
      from public.reservations v join public.restaurants r on r.id = v.restaurant_id join public.branches b on b.id = v.branch_id
      join public.dining_tables t on t.id = v.table_id where r.slug = p_restaurant and v.customer_id = auth.uid()), '[]')
  ) where auth.uid() is not null;
$$;

-- ---------- contact form, event enquiry and waiting list
create function public.send_guest_message(p_restaurant text, p_kind public.message_kind, p_name text, p_phone text,
  p_message text default '', p_reference text default null, p_branch text default null, p_details jsonb default '{}')
returns void
language plpgsql security definer set search_path = '' as $$
declare v_rest uuid; v_branch uuid;
begin
  select id into v_rest from public.restaurants where slug = p_restaurant and is_active;
  if v_rest is null then raise exception 'Restaurant not found' using errcode = 'P0002'; end if;
  select id into v_branch from public.branches where restaurant_id = v_rest and (slug = p_branch or name = p_branch) limit 1;
  -- a simple brake: at most 5 messages per phone number per hour
  if (select count(*) from public.guest_messages where phone = trim(p_phone) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'You sent a few messages already. We will call you soon.' using errcode = '54000';
  end if;
  insert into public.guest_messages (restaurant_id, branch_id, kind, name, phone, message, reference, details)
  values (v_rest, v_branch, p_kind, left(trim(coalesce(p_name, '')), 80), trim(p_phone), left(coalesce(p_message, ''), 1000), left(p_reference, 30),
          case when jsonb_typeof(p_details) = 'object' and length(p_details::text) < 2000 then p_details else '{}' end);
end $$;

revoke all on function public.get_menu_web, public.place_web_order, public.get_web_order, public.get_reservation, public.get_my_account, public.send_guest_message from public;
grant execute on function public.get_menu_web, public.place_web_order, public.get_web_order, public.get_reservation, public.send_guest_message to anon, authenticated;
grant execute on function public.get_my_account to authenticated;
revoke all on function private.make_profile from public, anon, authenticated;
