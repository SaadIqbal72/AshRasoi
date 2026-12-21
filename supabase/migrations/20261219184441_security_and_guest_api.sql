-- RestoraOS 3/3: who can see what, and the only functions a guest phone can call

-- ---------- staff helpers
create function private.has_role(p_restaurant uuid, p_roles public.staff_role[] default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.staff s
    where s.user_id = (select auth.uid()) and s.restaurant_id = p_restaurant
      and (p_roles is null or s.role = any (p_roles)));
$$;
grant usage on schema private to authenticated;
revoke all on all functions in schema private from public, anon;
grant execute on function private.has_role to authenticated;

-- ---------- row level security on every table. Guests get no direct access at all.
do $$ declare r text; begin
  foreach r in array array['restaurants','branches','staff','dining_tables','menu_categories','menu_items',
    'item_option_groups','item_options','table_sessions','orders','order_items','order_events',
    'service_requests','payments','meal_ratings'] loop
    execute format('alter table public.%I enable row level security', r);
    execute format('revoke all on public.%I from anon, authenticated', r);
    execute format('grant select on public.%I to authenticated', r);
  end loop;
end $$;

create policy "staff see their restaurant" on public.restaurants for select to authenticated using (private.has_role(id));
do $$ declare r text; begin
  foreach r in array array['branches','staff','dining_tables','menu_categories','menu_items','table_sessions',
    'orders','order_items','order_events','service_requests','payments','meal_ratings'] loop
    execute format('create policy "staff see their restaurant" on public.%I for select to authenticated using (private.has_role(restaurant_id))', r);
  end loop;
end $$;
create policy "staff see options" on public.item_option_groups for select to authenticated
  using (exists (select 1 from public.menu_items m where m.id = menu_item_id));
create policy "staff see options" on public.item_options for select to authenticated
  using (exists (select 1 from public.item_option_groups g where g.id = group_id));

-- owners and managers run the menu and tables
grant insert, update, delete on public.branches, public.dining_tables, public.menu_categories, public.menu_items,
  public.item_option_groups, public.item_options to authenticated;
do $$ declare r text; begin
  foreach r in array array['branches','dining_tables','menu_categories','menu_items'] loop
    execute format($f$create policy "managers edit" on public.%I for all to authenticated
      using (private.has_role(restaurant_id, array['owner','manager']::public.staff_role[]))
      with check (private.has_role(restaurant_id, array['owner','manager']::public.staff_role[]))$f$, r);
  end loop;
end $$;
create policy "managers edit" on public.item_option_groups for all to authenticated
  using (exists (select 1 from public.menu_items m where m.id = menu_item_id and private.has_role(m.restaurant_id, array['owner','manager']::public.staff_role[])))
  with check (exists (select 1 from public.menu_items m where m.id = menu_item_id and private.has_role(m.restaurant_id, array['owner','manager']::public.staff_role[])));
create policy "managers edit" on public.item_options for all to authenticated
  using (exists (select 1 from public.item_option_groups g join public.menu_items m on m.id = g.menu_item_id where g.id = group_id and private.has_role(m.restaurant_id, array['owner','manager']::public.staff_role[])))
  with check (exists (select 1 from public.item_option_groups g join public.menu_items m on m.id = g.menu_item_id where g.id = group_id and private.has_role(m.restaurant_id, array['owner','manager']::public.staff_role[])));

-- only owners manage staff
grant insert, update, delete on public.staff to authenticated;
create policy "owners manage staff" on public.staff for all to authenticated
  using (private.has_role(restaurant_id, array['owner']::public.staff_role[]))
  with check (private.has_role(restaurant_id, array['owner']::public.staff_role[]));

-- any staff member can move an order on, but never edit its price
grant update (status, estimated_minutes) on public.orders to authenticated;
create policy "staff move orders on" on public.orders for update to authenticated
  using (private.has_role(restaurant_id)) with check (private.has_role(restaurant_id));
grant update (is_done) on public.service_requests to authenticated;
create policy "staff finish requests" on public.service_requests for update to authenticated
  using (private.has_role(restaurant_id)) with check (private.has_role(restaurant_id));

-- ---------- cashier: take the payment and free the table in one step
create function public.close_table(p_session uuid, p_method public.payment_method) returns numeric
language plpgsql security definer set search_path = '' as $$
declare s public.table_sessions; v_total numeric;
begin
  select * into s from public.table_sessions where id = p_session for update;
  if s.id is null or not private.has_role(s.restaurant_id, array['owner','manager','cashier']::public.staff_role[]) then
    raise exception 'You cannot close this table' using errcode = '42501';
  end if;
  if s.status = 'closed' then raise exception 'This table is already closed'; end if;
  select coalesce(sum(total), 0) into v_total from public.orders where session_id = s.id and status <> 'cancelled';
  if v_total > 0 then
    insert into public.payments (restaurant_id, session_id, method, amount) values (s.restaurant_id, s.id, p_method, v_total);
  end if;
  update public.service_requests set is_done = true where session_id = s.id;
  update public.table_sessions set status = 'closed', closed_at = now() where id = s.id;
  return v_total;
end $$;

-- ---------- guest phone: these six functions, nothing else
-- 1. after the scan
create function public.open_table(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.dining_tables; v_key uuid;
begin
  select d.* into t from public.dining_tables d join public.restaurants r on r.id = d.restaurant_id
  where d.qr_token = p_token and d.is_active and r.is_active;
  if t.id is null then raise exception 'TABLE_NOT_FOUND'; end if;
  insert into public.table_sessions (restaurant_id, branch_id, table_id) values (t.restaurant_id, t.branch_id, t.id)
    on conflict (table_id) where status <> 'closed' do nothing;
  select guest_key into v_key from public.table_sessions where table_id = t.id and status <> 'closed';
  return jsonb_build_object('guestKey', v_key);
end $$;

create function private.visit(p_guest_key uuid, p_must_be_open boolean) returns public.table_sessions
language plpgsql stable security definer set search_path = '' as $$
declare s public.table_sessions;
begin
  select * into s from public.table_sessions
  where guest_key = p_guest_key and (status <> 'closed' or closed_at > now() - interval '24 hours');
  if s.id is null then raise exception 'VISIT_ENDED'; end if;
  if p_must_be_open and s.status = 'closed' then raise exception 'VISIT_ENDED'; end if;
  return s;
end $$;

-- 2. the menu
create function public.get_menu(p_guest_key uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s public.table_sessions := private.visit(p_guest_key, false);
begin
  return jsonb_build_object(
    'categories', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'image', c.image_url) order by c.sort)
      from public.menu_categories c where c.restaurant_id = s.restaurant_id), '[]'),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'categoryId', m.category_id, 'name', m.name, 'short', m.short_description, 'description', m.description,
        'price', m.price, 'image', m.image_url, 'minutes', m.prep_minutes, 'available', m.is_available, 'popular', m.is_popular,
        'rating', m.rating_avg, 'ratings', m.rating_count,
        'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'required', g.is_required,
            'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'detail', o.detail, 'priceChange', o.price_change) order by o.sort), '[]')
              from public.item_options o where o.group_id = g.id)) order by g.sort)
          from public.item_option_groups g where g.menu_item_id = m.id), '[]')) order by m.sort)
      from public.menu_items m where m.restaurant_id = s.restaurant_id), '[]'));
end $$;

-- 3. table, orders and bill
create function public.get_visit(p_guest_key uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s public.table_sessions := private.visit(p_guest_key, false);
begin
  return (select jsonb_build_object(
    'status', s.status, 'openedAt', s.opened_at,
    'restaurant', r.name, 'branch', b.name, 'address', b.address, 'table', t.number, 'area', t.area,
    'waiterCalled', exists (select 1 from public.service_requests q where q.session_id = s.id and q.kind = 'waiter' and not q.is_done),
    'paid', exists (select 1 from public.payments p where p.session_id = s.id),
    'total', (select coalesce(sum(o.total), 0) from public.orders o where o.session_id = s.id and o.status <> 'cancelled'),
    'orders', coalesce((select jsonb_agg(jsonb_build_object(
        'id', o.id, 'no', o.order_no, 'status', o.status, 'note', o.note, 'total', o.total,
        'minutes', o.estimated_minutes, 'placedAt', o.placed_at,
        'events', (select coalesce(jsonb_object_agg(e.status, e.at), '{}') from public.order_events e where e.order_id = o.id),
        'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'menuItemId', i.menu_item_id, 'name', i.name, 'options', i.options,
            'quantity', i.quantity, 'lineTotal', i.line_total, 'image', m.image_url,
            'stars', (select g.stars from public.meal_ratings g where g.order_item_id = i.id)) order by i.name), '[]')
          from public.order_items i left join public.menu_items m on m.id = i.menu_item_id where i.order_id = o.id)
      ) order by o.placed_at desc) from public.orders o where o.session_id = s.id), '[]'))
  from public.restaurants r, public.branches b, public.dining_tables t
  where r.id = s.restaurant_id and b.id = s.branch_id and t.id = s.table_id);
end $$;

-- 4. place an order. Prices always come from the menu here, never from the phone.
create function public.place_order(p_guest_key uuid, p_request_id uuid, p_items jsonb, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.table_sessions := private.visit(p_guest_key, true);
  v_order uuid; v_line jsonb; m public.menu_items; v_qty integer; v_ids uuid[]; v_extra numeric; v_names text; v_found integer;
  v_prep integer := 0; v_queue integer;
begin
  -- one at a time per table, so two phones cannot race each other
  perform 1 from public.table_sessions where id = s.id for update;
  select id into v_order from public.orders where session_id = s.id and request_id = p_request_id;
  if v_order is not null then return jsonb_build_object('orderId', v_order); end if;
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 30 then raise exception 'BAD_ORDER'; end if;
  if (select count(*) from public.orders where session_id = s.id and status = 'new') >= 3 then raise exception 'WAIT_FOR_STAFF'; end if;
  if (select status from public.table_sessions where id = s.id) = 'bill_requested' then
    update public.table_sessions set status = 'open' where id = s.id;
    update public.service_requests set is_done = true where session_id = s.id and kind = 'bill';
  end if;

  select count(*) into v_queue from public.orders where branch_id = s.branch_id and status in ('new', 'accepted', 'cooking')
    and placed_at > now() - interval '6 hours';
  insert into public.orders (restaurant_id, branch_id, session_id, request_id, note)
    values (s.restaurant_id, s.branch_id, s.id, p_request_id, left(coalesce(trim(p_note), ''), 300)) returning id into v_order;

  for v_line in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_line->>'quantity')::integer;
    if v_qty is null or v_qty not between 1 and 20 then raise exception 'BAD_ORDER'; end if;
    select * into m from public.menu_items where id = (v_line->>'itemId')::uuid and restaurant_id = s.restaurant_id;
    if m.id is null then raise exception 'BAD_ORDER'; end if;
    if not m.is_available then raise exception 'SOLD_OUT:%', m.name; end if;
    select coalesce(array_agg(distinct x::uuid), '{}') into v_ids from jsonb_array_elements_text(coalesce(v_line->'optionIds', '[]')) x;
    select coalesce(sum(o.price_change), 0), coalesce(string_agg(split_part(o.name, ',', 1), ', ' order by g.sort), ''), count(*)
      into v_extra, v_names, v_found
      from public.item_options o join public.item_option_groups g on g.id = o.group_id
      where o.id = any (v_ids) and g.menu_item_id = m.id;
    -- every option must belong to this dish, one per group, and required groups must be filled
    if v_found <> cardinality(v_ids)
      or v_found <> (select count(distinct o.group_id) from public.item_options o where o.id = any (v_ids))
      or exists (select 1 from public.item_option_groups g where g.menu_item_id = m.id and g.is_required
        and not exists (select 1 from public.item_options o where o.group_id = g.id and o.id = any (v_ids)))
    then raise exception 'BAD_ORDER'; end if;
    insert into public.order_items (order_id, restaurant_id, menu_item_id, name, options, quantity, unit_price)
      values (v_order, s.restaurant_id, m.id, m.name, v_names, v_qty, m.price + v_extra);
    v_prep := greatest(v_prep, m.prep_minutes);
  end loop;

  -- slowest dish, plus 5 minutes for every 4 orders already in the kitchen
  update public.orders set total = (select sum(line_total) from public.order_items where order_id = v_order),
    estimated_minutes = v_prep + (v_queue / 4) * 5 where id = v_order;
  return jsonb_build_object('orderId', v_order);
end $$;

-- 5. call a waiter or ask for the bill
create function public.request_service(p_guest_key uuid, p_kind public.service_kind) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.table_sessions := private.visit(p_guest_key, true);
begin
  insert into public.service_requests (restaurant_id, session_id, kind) values (s.restaurant_id, s.id, p_kind)
    on conflict (session_id, kind) where not is_done do nothing;
  if p_kind = 'bill' then update public.table_sessions set status = 'bill_requested' where id = s.id; end if;
end $$;

-- 6. rate the meal, only dishes this table really received
create function public.rate_meal(p_guest_key uuid, p_ratings jsonb, p_comment text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare s public.table_sessions := private.visit(p_guest_key, false);
begin
  insert into public.meal_ratings (order_item_id, restaurant_id, menu_item_id, stars, comment)
  select i.id, s.restaurant_id, i.menu_item_id, (x->>'stars')::integer, left(coalesce(trim(p_comment), ''), 300)
  from jsonb_array_elements(p_ratings) x
  join public.order_items i on i.id = (x->>'orderItemId')::uuid
  join public.orders o on o.id = i.order_id and o.session_id = s.id and o.status = 'served'
  on conflict (order_item_id) do nothing;
end $$;

revoke all on all functions in schema public from public, anon, authenticated;
revoke all on function private.visit from public, anon, authenticated;
grant execute on function public.open_table, public.get_menu, public.get_visit, public.place_order,
  public.request_service, public.rate_meal to anon, authenticated;
grant execute on function public.close_table to authenticated;

-- live updates for the kitchen and dashboard screens
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.orders, public.service_requests, public.table_sessions;
  end if;
end $$;
