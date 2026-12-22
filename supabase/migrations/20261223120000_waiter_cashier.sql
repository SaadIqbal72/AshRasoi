-- Waiter and cashier: live tables, order cards, point of sale, payments, orders list.
-- Staff of the restaurant only (private.has_role). Prices are always worked out here, never trusted from the screen.

alter table public.orders add column if not exists guests smallint;
alter table public.orders add column if not exists taken_by uuid references auth.users on delete set null;
alter table public.payments add column if not exists received numeric(10,2);
alter table public.payments add column if not exists order_id uuid references public.orders on delete set null;
-- takeaway and delivery are paid without a table visit
alter table public.payments alter column session_id drop not null;
-- a walk-in takeaway at the till may have no phone number
alter table public.orders drop constraint if exists orders_has_guest;
alter table public.orders add constraint orders_has_guest check (session_id is not null or customer_phone is not null or channel = 'walk_in');

create or replace function private.branch_restaurant(p_branch uuid, p_roles public.staff_role[] default null)
returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  select restaurant_id into v from public.branches where id = p_branch;
  if v is null or not private.has_role(v, p_roles) then raise exception 'You cannot work at this branch' using errcode = '42501'; end if;
  return v;
end $$;

-- one order as the screens need it
create or replace function private.order_json(o public.orders) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', o.id, 'no', o.order_no, 'status', o.status, 'service', o.service, 'channel', o.channel,
    'table', o.table_no, 'sessionId', o.session_id, 'note', o.note, 'total', o.total, 'minutes', o.estimated_minutes,
    'placedAt', o.placed_at, 'guests', o.guests, 'customer', o.customer_name, 'phone', o.customer_phone, 'address', o.address,
    'payment', o.payment, 'paymentStatus', o.payment_status, 'rider', o.rider_name,
    'paid', o.payment_status = 'paid' or exists (select 1 from public.payments p where p.session_id = o.session_id and o.session_id is not null),
    'events', (select coalesce(jsonb_object_agg(e.status, jsonb_build_object('at', e.at, 'by', (select s.full_name from public.staff s where s.user_id = e.changed_by and s.restaurant_id = o.restaurant_id))), '{}') from public.order_events e where e.order_id = o.id),
    'takenBy', (select s.full_name from public.staff s where s.user_id = o.taken_by and s.restaurant_id = o.restaurant_id),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'menuItemId', i.menu_item_id, 'name', i.name, 'options', i.options, 'quantity', i.quantity, 'unitPrice', i.unit_price, 'lineTotal', i.line_total, 'image', m.image_url) order by i.name), '[]')
      from public.order_items i left join public.menu_items m on m.id = i.menu_item_id where i.order_id = o.id)
  );
$$;

-- 1. Live tables: every table with its visit and open orders, plus the numbers on top
create or replace function public.dash_live(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch); v_day timestamptz := date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi';
begin
  return jsonb_build_object(
    'tables', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', t.id, 'number', t.number, 'area', t.area, 'seats', t.seats, 'level', coalesce(f.level, 0), 'floor', coalesce(f.name, 'Ground floor'),
        'sessionId', s.id, 'openedAt', s.opened_at, 'billAsked', s.status = 'bill_requested',
        'waiterCalled', exists (select 1 from public.service_requests q where q.session_id = s.id and q.kind = 'waiter' and not q.is_done),
        'paid', exists (select 1 from public.payments p where p.session_id = s.id),
        'reservedFor', (select to_char(r.starts_at at time zone 'Asia/Karachi', 'FMHH12:MI AM') from public.reservations r
            where r.table_id = t.id and r.status in ('confirmed', 'pending') and r.starts_at between now() - interval '20 minutes' and now() + interval '12 hours' order by r.starts_at limit 1)
      ) order by t.number), '[]')
      from public.dining_tables t left join public.floors f on f.id = t.floor_id
      left join public.table_sessions s on s.table_id = t.id and s.status <> 'closed'
      where t.branch_id = p_branch and t.is_active),
    'orders', (select coalesce(jsonb_agg(private.order_json(o) order by o.placed_at desc), '[]') from public.orders o
      where o.branch_id = p_branch and o.placed_at >= v_day - interval '6 hours'
        and (o.status not in ('served', 'cancelled', 'delivered') or exists (select 1 from public.table_sessions s where s.id = o.session_id and s.status <> 'closed'))),
    'kpi', (select jsonb_build_object(
        'sales', coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0),
        'orders', count(*) filter (where o.status <> 'cancelled'),
        'byQr', count(*) filter (where o.channel = 'qr_table'),
        'kitchenMinutes', coalesce(round(avg(extract(epoch from (r.at - a.at)) / 60) filter (where r.at is not null and a.at is not null)), 0)
      ) from public.orders o
        left join lateral (select at from public.order_events e where e.order_id = o.id and e.status = 'accepted' limit 1) a on true
        left join lateral (select at from public.order_events e where e.order_id = o.id and e.status = 'ready' limit 1) r on true
      where o.branch_id = p_branch and o.placed_at >= v_day),
    'top', (select coalesce(jsonb_agg(x order by x->>'qty' desc), '[]') from (
        select jsonb_build_object('name', i.name, 'qty', sum(i.quantity), 'image', max(m.image_url)) x
        from public.order_items i join public.orders o on o.id = i.order_id left join public.menu_items m on m.id = i.menu_item_id
        where o.branch_id = p_branch and o.placed_at >= v_day and o.status <> 'cancelled'
        group by i.name order by sum(i.quantity) desc limit 5) q)
  );
end $$;

-- 2. Orders list (all channels) with filters and pages
create or replace function public.dash_orders(p_branch uuid, p_filter text default 'all', p_search text default '', p_limit int default 10, p_offset int default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch); v_day timestamptz := date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi'; v_q text := lower(btrim(coalesce(p_search, '')));
begin
  return (with base as (
      select o.* from public.orders o where o.branch_id = p_branch and o.placed_at >= v_day
    ), f as (
      select * from base b where
        (p_filter = 'all' or (p_filter = 'open' and b.status not in ('served', 'delivered', 'cancelled'))
          or (p_filter = 'dine_in' and b.service = 'dine_in') or (p_filter = 'pickup' and b.service = 'pickup') or (p_filter = 'delivery' and b.service = 'delivery'))
        and (v_q = '' or b.order_no::text = v_q or ('table ' || b.table_no) = v_q or b.table_no::text = v_q or lower(coalesce(b.customer_name, '')) like '%' || v_q || '%')
    )
    select jsonb_build_object(
      'orders', (select coalesce(jsonb_agg(private.order_json(x) order by x.placed_at desc), '[]') from (select * from f order by placed_at desc limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)) x),
      'count', (select count(*) from f),
      'counts', (select jsonb_build_object('all', count(*), 'open', count(*) filter (where status not in ('served', 'delivered', 'cancelled')),
          'dine_in', count(*) filter (where service = 'dine_in'), 'pickup', count(*) filter (where service = 'pickup'), 'delivery', count(*) filter (where service = 'delivery')) from base),
      'kpi', (select jsonb_build_object('open', count(*) filter (where status not in ('served', 'delivered', 'cancelled')), 'waiting', count(*) filter (where status = 'new'),
          'sales', coalesce(sum(total) filter (where status <> 'cancelled'), 0), 'orders', count(*), 'cancelled', count(*) filter (where status = 'cancelled'),
          'lastCancelled', (select order_no from base where status = 'cancelled' order by placed_at desc limit 1),
          'avgMinutes', coalesce((select round(avg(extract(epoch from (r.at - b2.placed_at)) / 60)) from base b2 join public.order_events r on r.order_id = b2.id and r.status = 'ready'), 0)) from base)
    ));
end $$;

create or replace function public.dash_order(p_order uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare o public.orders;
begin
  select * into o from public.orders where id = p_order;
  if o.id is null or not private.has_role(o.restaurant_id) then raise exception 'Order not found' using errcode = '42501'; end if;
  return private.order_json(o) || jsonb_build_object('area', (select t.area from public.table_sessions s join public.dining_tables t on t.id = s.table_id where s.id = o.session_id));
end $$;

-- 3. Move an order along: accept, cook, ready, served, or cancel. Also "update time".
create or replace function public.dash_set_status(p_order uuid, p_status public.order_status, p_minutes int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare o public.orders; ok boolean;
begin
  select * into o from public.orders where id = p_order for update;
  if o.id is null or not private.has_role(o.restaurant_id, array['owner', 'manager', 'cashier', 'waiter', 'chef']::public.staff_role[]) then raise exception 'You cannot change this order' using errcode = '42501'; end if;
  if p_minutes is not null then
    if p_minutes not between 1 and 180 then raise exception 'Time must be between 1 and 180 minutes'; end if;
    update public.orders set estimated_minutes = greatest(1, round(extract(epoch from (now() - coalesce((select at from public.order_events where order_id = o.id and status = 'accepted' limit 1), o.placed_at))) / 60)::int + p_minutes) where id = o.id;
  end if;
  if p_status is distinct from o.status then
    ok := case o.status
      when 'new' then p_status in ('accepted', 'cancelled')
      when 'accepted' then p_status in ('cooking', 'ready', 'cancelled')
      when 'cooking' then p_status in ('ready', 'cancelled')
      when 'ready' then p_status in ('served', 'on_the_way') and not (p_status = 'served' and o.service = 'delivery')
      else false end;
    if not ok then raise exception 'This order cannot go from % to %', o.status, p_status; end if;
    update public.orders set status = p_status where id = o.id;
  end if;
  select * into o from public.orders where id = p_order;
  return private.order_json(o);
end $$;

-- 4. Point of sale: staff take an order at the till (dine in at a table, takeaway or delivery)
create or replace function public.dash_pos_order(p_branch uuid, p_request_id uuid, p_service public.service_mode, p_table int, p_items jsonb,
  p_note text default '', p_guests int default null, p_customer text default null, p_phone text default null, p_address text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]);
  v_t public.dining_tables; v_s uuid; v_order uuid; v_line jsonb; m public.menu_items; v_qty int; v_ids uuid[]; v_extra numeric; v_names text; v_found int; v_prep int := 0; v_queue int; v_more text;
begin
  select id into v_order from public.orders where restaurant_id = v_r and request_id = p_request_id;
  if v_order is not null then return (select private.order_json(o) from public.orders o where o.id = v_order); end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 40 then raise exception 'Add at least one dish'; end if;
  if p_service = 'dine_in' then
    select * into v_t from public.dining_tables where branch_id = p_branch and number = p_table and is_active;
    if v_t.id is null then raise exception 'Pick a table for dine in'; end if;
    select id into v_s from public.table_sessions where table_id = v_t.id and status <> 'closed' for update;
    if v_s is null then
      insert into public.table_sessions (restaurant_id, branch_id, table_id) values (v_r, p_branch, v_t.id) returning id into v_s;
    elsif (select status from public.table_sessions where id = v_s) = 'bill_requested' then
      update public.table_sessions set status = 'open' where id = v_s;
    end if;
  elsif p_service = 'delivery' and length(btrim(coalesce(p_address, ''))) < 5 then raise exception 'Write the delivery address';
  end if;

  select count(*) into v_queue from public.orders where branch_id = p_branch and status in ('new', 'accepted', 'cooking') and placed_at > now() - interval '6 hours';
  insert into public.orders (restaurant_id, branch_id, session_id, request_id, note, table_no, service, channel, status, guests, customer_name, customer_phone, address, payment, taken_by)
    values (v_r, p_branch, v_s, p_request_id, left(coalesce(btrim(p_note), ''), 300), case when p_service = 'dine_in' then p_table end, p_service, 'walk_in', 'accepted',
      case when p_guests between 1 and 60 then p_guests end, nullif(left(btrim(coalesce(p_customer, '')), 60), ''), nullif(left(btrim(coalesce(p_phone, '')), 20), ''),
      nullif(left(btrim(coalesce(p_address, '')), 200), ''), (case when p_service = 'dine_in' then 'pay_at_table' else 'cod' end)::public.web_payment, auth.uid())
    returning id into v_order;

  for v_line in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_line->>'quantity')::int;
    if v_qty is null or v_qty not between 1 and 50 then raise exception 'Check the amounts'; end if;
    select * into m from public.menu_items where id = (v_line->>'itemId')::uuid and restaurant_id = v_r;
    if m.id is null then raise exception 'A dish is not on the menu any more'; end if;
    if not m.is_available then raise exception '% is sold out', m.name; end if;
    select coalesce(array_agg(distinct x::uuid), '{}') into v_ids from jsonb_array_elements_text(coalesce(v_line->'optionIds', '[]')) x;
    select coalesce(sum(o.price_change), 0), coalesce(string_agg(split_part(o.name, ',', 1), ', ' order by g.sort, o.sort), ''), count(*) into v_extra, v_names, v_found
      from public.item_options o join public.item_option_groups g on g.id = o.group_id where o.id = any (v_ids) and g.menu_item_id = m.id;
    if v_found <> cardinality(v_ids) or exists (select 1 from public.item_option_groups g where g.menu_item_id = m.id and g.is_required
        and (select count(*) from public.item_options o where o.group_id = g.id and o.id = any (v_ids)) <> 1) then raise exception 'Pick the size for %', m.name; end if;
    -- spice level and a short note from the till ("Medium, less oil")
    v_more := left(btrim(coalesce(v_line->>'extra', '')), 80);
    insert into public.order_items (order_id, restaurant_id, menu_item_id, name, options, quantity, unit_price)
      values (v_order, v_r, m.id, m.name, concat_ws(', ', nullif(v_names, ''), nullif(v_more, '')), v_qty, m.price + v_extra);
    v_prep := greatest(v_prep, m.prep_minutes);
  end loop;
  update public.orders set dishes_total = (select sum(line_total) from public.order_items where order_id = v_order),
    total = (select sum(line_total) from public.order_items where order_id = v_order), estimated_minutes = v_prep + (v_queue / 4) * 5 where id = v_order;
  return (select private.order_json(o) from public.orders o where o.id = v_order);
end $$;

-- 5. Take payment: a table visit (all its orders) or one takeaway / delivery order
create or replace function public.dash_take_payment(p_session uuid, p_order uuid, p_method public.payment_method, p_received numeric default null, p_discount numeric default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_r uuid; v_total numeric; v_disc numeric := greatest(0, coalesce(p_discount, 0)); v_pay uuid; v_no bigint;
begin
  if p_session is not null then
    select restaurant_id into v_r from public.table_sessions where id = p_session and status <> 'closed' for update;
    if v_r is null then raise exception 'This table is already closed'; end if;
    if exists (select 1 from public.payments where session_id = p_session) then raise exception 'This table is already paid'; end if;
    select coalesce(sum(total), 0) into v_total from public.orders where session_id = p_session and status <> 'cancelled';
  else
    select restaurant_id, total, order_no into v_r, v_total, v_no from public.orders where id = p_order and status <> 'cancelled' for update;
    if v_r is null then raise exception 'Order not found'; end if;
    if (select payment_status from public.orders where id = p_order) = 'paid' then raise exception 'This order is already paid'; end if;
  end if;
  if not private.has_role(v_r, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]) then raise exception 'You cannot take payments' using errcode = '42501'; end if;
  if v_total <= 0 then raise exception 'Nothing to pay yet'; end if;
  if v_disc > v_total * 0.5 then raise exception 'A discount over half the bill needs the manager'; end if;
  v_total := v_total - v_disc;
  if p_method = 'cash' and (p_received is null or p_received < v_total) then raise exception 'Cash received is less than the bill'; end if;
  insert into public.payments (restaurant_id, session_id, order_id, method, amount, received, taken_by)
    values (v_r, p_session, p_order, p_method, v_total, case when p_method = 'cash' then p_received else v_total end, auth.uid()) returning id into v_pay;
  if p_session is not null then
    update public.orders set payment_status = 'paid', discount = case when v_disc > 0 then v_disc else discount end where session_id = p_session and status <> 'cancelled';
    update public.service_requests set is_done = true where session_id = p_session and kind = 'bill';
    select max(order_no) into v_no from public.orders where session_id = p_session;
  else
    update public.orders set payment_status = 'paid', discount = case when v_disc > 0 then v_disc else discount end where id = p_order;
  end if;
  return jsonb_build_object('paymentId', v_pay, 'paid', v_total, 'received', case when p_method = 'cash' then p_received else v_total end,
    'change', case when p_method = 'cash' then p_received - v_total else 0 end, 'method', p_method, 'orderNo', v_no, 'at', now());
end $$;

-- 6. Guests left: the table is free again
create or replace function public.dash_free_table(p_session uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid;
begin
  select restaurant_id into v_r from public.table_sessions where id = p_session and status <> 'closed' for update;
  if v_r is null then return; end if;
  if not private.has_role(v_r, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]) then raise exception 'You cannot close tables' using errcode = '42501'; end if;
  if exists (select 1 from public.orders where session_id = p_session and status not in ('served', 'cancelled')) then raise exception 'Some food is not served yet'; end if;
  if not exists (select 1 from public.payments where session_id = p_session) and exists (select 1 from public.orders where session_id = p_session and status <> 'cancelled') then
    raise exception 'Take the payment first';
  end if;
  update public.service_requests set is_done = true where session_id = p_session;
  update public.table_sessions set status = 'closed', closed_at = now() where id = p_session;
end $$;

-- 7. "I am on my way": the waiter call is answered
create or replace function public.dash_answer_call(p_session uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid;
begin
  select restaurant_id into v_r from public.table_sessions where id = p_session;
  if v_r is null or not private.has_role(v_r) then raise exception 'You cannot see this table' using errcode = '42501'; end if;
  update public.service_requests set is_done = true where session_id = p_session and kind = 'waiter';
end $$;

-- 8. Menu for the till: every dish (sold out too) with options
create or replace function public.dash_menu(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch);
begin
  return jsonb_build_object(
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.sort), '[]') from public.menu_categories c where c.restaurant_id = v_r),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'categoryId', m.category_id, 'name', m.name, 'price', m.price, 'image', m.image_url,
        'available', m.is_available, 'minutes', m.prep_minutes, 'popular', m.is_popular, 'spicy', m.is_spicy,
        'groups', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'required', g.is_required,
            'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'price', o.price_change) order by o.sort), '[]') from public.item_options o where o.group_id = g.id)) order by g.sort), '[]')
          from public.item_option_groups g where g.menu_item_id = m.id)
      ) order by m.sort, m.name), '[]') from public.menu_items m where m.restaurant_id = v_r)
  );
end $$;

revoke all on function private.branch_restaurant(uuid, public.staff_role[]) from public, anon;
revoke all on function private.order_json(public.orders) from public, anon;
grant execute on function private.branch_restaurant(uuid, public.staff_role[]) to authenticated;
grant execute on function private.order_json(public.orders) to authenticated;
do $$ declare f text; begin
  foreach f in array array['dash_live(uuid)', 'dash_orders(uuid,text,text,int,int)', 'dash_order(uuid)', 'dash_set_status(uuid,public.order_status,int)',
    'dash_pos_order(uuid,uuid,public.service_mode,int,jsonb,text,int,text,text,text)', 'dash_take_payment(uuid,uuid,public.payment_method,numeric,numeric)',
    'dash_free_table(uuid)', 'dash_answer_call(uuid)', 'dash_menu(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
