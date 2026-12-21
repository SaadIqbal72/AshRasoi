-- Online payments for website orders (card, JazzCash or Easypaisa).
-- Test mode is on until a payment company is connected: the guest can try a payment and no money moves.
-- With a real company, its webhook (server side, never the browser) marks the payment paid instead.

create type public.web_payment_status as enum ('unpaid', 'pending', 'paid', 'failed');

alter table public.restaurants add column if not exists payments_test_mode boolean not null default true;
alter table public.orders add column if not exists payment_status public.web_payment_status not null default 'unpaid';

create table public.online_payments (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  order_id uuid not null references public.orders on delete cascade,
  provider text not null default 'test',
  method public.web_payment not null check (method in ('card', 'wallet')),
  amount numeric(10,2) not null check (amount > 0),
  status public.web_payment_status not null default 'pending' check (status <> 'unpaid'),
  provider_ref text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index on public.online_payments (order_id);
alter table public.online_payments enable row level security;
grant select on public.online_payments to authenticated;
create policy "staff see their restaurant" on public.online_payments for select to authenticated using (private.has_role(restaurant_id));

-- finds a website order by number and the last 4 phone digits (or the signed-in owner)
create function private.web_order_id(p_restaurant text, p_order_no bigint, p_phone_last4 text) returns uuid
language sql stable security definer set search_path = '' as $$
  select o.id from public.orders o join public.restaurants r on r.id = o.restaurant_id
  where r.slug = p_restaurant and o.order_no = p_order_no and o.session_id is null
    and ((p_phone_last4 is not null and length(p_phone_last4) = 4 and right(regexp_replace(o.customer_phone, '\D', '', 'g'), 4) = p_phone_last4)
         or (o.customer_id is not null and o.customer_id = auth.uid()));
$$;

-- starts a payment for the order total. Returns the payment id and amount.
create function public.start_online_payment(p_restaurant text, p_order_no bigint, p_phone_last4 text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders; v_id uuid;
begin
  select o.* into v_order from public.orders o where o.id = private.web_order_id(p_restaurant, p_order_no, p_phone_last4);
  if v_order.id is null then raise exception 'Order not found' using errcode = 'P0002'; end if;
  if v_order.payment not in ('card', 'wallet') then raise exception 'This order is not paid online' using errcode = '22023'; end if;
  if v_order.payment_status = 'paid' then raise exception 'This order is already paid' using errcode = '22023'; end if;
  if v_order.status = 'cancelled' then raise exception 'This order was cancelled' using errcode = '22023'; end if;
  -- one open payment at a time
  update public.online_payments set status = 'failed', finished_at = now() where order_id = v_order.id and status = 'pending';
  insert into public.online_payments (restaurant_id, order_id, method, amount) values (v_order.restaurant_id, v_order.id, v_order.payment, v_order.total)
  returning id into v_id;
  update public.orders set payment_status = 'pending' where id = v_order.id;
  return jsonb_build_object('payment_id', v_id, 'amount', v_order.total, 'method', v_order.payment);
end $$;

-- test mode only: finish the payment as paid or failed
create function public.finish_test_payment(p_restaurant text, p_payment_id uuid, p_success boolean) returns public.web_payment_status
language plpgsql security definer set search_path = '' as $$
declare v_pay public.online_payments; v_test boolean; v_status public.web_payment_status;
begin
  select p.* into v_pay from public.online_payments p join public.restaurants r on r.id = p.restaurant_id where p.id = p_payment_id and r.slug = p_restaurant;
  if v_pay.id is null then raise exception 'Payment not found' using errcode = 'P0002'; end if;
  select payments_test_mode into v_test from public.restaurants where id = v_pay.restaurant_id;
  if not v_test then raise exception 'Test payments are switched off' using errcode = '42501'; end if;
  if v_pay.status <> 'pending' then return v_pay.status; end if;
  v_status := case when p_success then 'paid' else 'failed' end;
  update public.online_payments set status = v_status, finished_at = now(), provider_ref = 'TEST-' || left(replace(p_payment_id::text, '-', ''), 10) where id = v_pay.id;
  update public.orders set payment_status = v_status where id = v_pay.order_id;
  return v_status;
end $$;

-- after a failed online payment the guest can pay with cash (delivery, pickup) or at the table (dine in)
create function public.switch_to_cash(p_restaurant text, p_order_no bigint, p_phone_last4 text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_order public.orders;
begin
  select o.* into v_order from public.orders o where o.id = private.web_order_id(p_restaurant, p_order_no, p_phone_last4);
  if v_order.id is null then raise exception 'Order not found' using errcode = 'P0002'; end if;
  if v_order.payment_status = 'paid' then raise exception 'This order is already paid' using errcode = '22023'; end if;
  update public.online_payments set status = 'failed', finished_at = now() where order_id = v_order.id and status = 'pending';
  update public.orders set payment = case when service = 'dine_in' then 'pay_at_table'::public.web_payment else 'cod'::public.web_payment end, payment_status = 'unpaid'
  where id = v_order.id;
end $$;

-- get_web_order now also says whether the order is paid
create or replace function public.get_web_order(p_restaurant text, p_order_no bigint, p_phone_last4 text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'order_no', o.order_no, 'branch', b.name, 'service', o.service, 'status', o.status, 'channel', o.channel, 'payment', o.payment, 'payment_status', o.payment_status,
    'name', o.customer_name, 'phone', o.customer_phone, 'email', o.customer_email, 'address', o.address, 'rider_note', o.rider_note,
    'placed_at', o.placed_at, 'scheduled_for', o.scheduled_for, 'estimated_minutes', o.estimated_minutes, 'code', o.discount_code,
    'dishes', o.dishes_total, 'discount', o.discount, 'delivery', o.delivery_fee, 'tax', o.tax, 'total', o.total,
    'rider_name', o.rider_name, 'rider_phone', o.rider_phone, 'table_no', o.table_no,
    'lines', (select jsonb_agg(jsonb_build_object('name', i.name, 'options', i.options, 'quantity', i.quantity, 'unit_price', i.unit_price,
                'slug', m.slug, 'image_url', m.image_url) order by i.name) from public.order_items i left join public.menu_items m on m.id = i.menu_item_id where i.order_id = o.id),
    'events', (select jsonb_agg(jsonb_build_object('status', e.status, 'at', e.at) order by e.at) from public.order_events e where e.order_id = o.id)
  )
  from public.orders o join public.restaurants r on r.id = o.restaurant_id join public.branches b on b.id = o.branch_id
  where o.id = private.web_order_id(p_restaurant, p_order_no, p_phone_last4);
$$;

revoke all on function public.start_online_payment, public.finish_test_payment, public.switch_to_cash from public;
grant execute on function public.start_online_payment, public.finish_test_payment, public.switch_to_cash to anon, authenticated;
revoke all on function private.web_order_id from public, anon, authenticated;
