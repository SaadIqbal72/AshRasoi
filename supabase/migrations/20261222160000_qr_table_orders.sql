-- QR orders at the table:
-- 1. optional groups such as "Add something" may have more than one choice; required groups (Size) need exactly one
-- 2. the table number is saved on the order, so staff screens can show it
create or replace function public.place_order(p_guest_key uuid, p_request_id uuid, p_items jsonb, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.table_sessions := private.visit(p_guest_key, true);
  v_order uuid; v_line jsonb; m public.menu_items; v_qty integer; v_ids uuid[]; v_extra numeric; v_names text; v_found integer;
  v_prep integer := 0; v_queue integer; v_table integer;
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

  select number into v_table from public.dining_tables where id = s.table_id;
  select count(*) into v_queue from public.orders where branch_id = s.branch_id and status in ('new', 'accepted', 'cooking')
    and placed_at > now() - interval '6 hours';
  insert into public.orders (restaurant_id, branch_id, session_id, request_id, note, table_no, service, channel)
    values (s.restaurant_id, s.branch_id, s.id, p_request_id, left(coalesce(trim(p_note), ''), 300), v_table, 'dine_in', 'qr_table')
    returning id into v_order;

  for v_line in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_line->>'quantity')::integer;
    if v_qty is null or v_qty not between 1 and 20 then raise exception 'BAD_ORDER'; end if;
    select * into m from public.menu_items where id = (v_line->>'itemId')::uuid and restaurant_id = s.restaurant_id;
    if m.id is null then raise exception 'BAD_ORDER'; end if;
    if not m.is_available then raise exception 'SOLD_OUT:%', m.name; end if;
    select coalesce(array_agg(distinct x::uuid), '{}') into v_ids from jsonb_array_elements_text(coalesce(v_line->'optionIds', '[]')) x;
    select coalesce(sum(o.price_change), 0), coalesce(string_agg(split_part(o.name, ',', 1), ', ' order by g.sort, o.sort), ''), count(*)
      into v_extra, v_names, v_found
      from public.item_options o join public.item_option_groups g on g.id = o.group_id
      where o.id = any (v_ids) and g.menu_item_id = m.id;
    -- every option must belong to this dish, and each required group must have exactly one choice
    if v_found <> cardinality(v_ids)
      or exists (select 1 from public.item_option_groups g where g.menu_item_id = m.id and g.is_required
        and (select count(*) from public.item_options o where o.group_id = g.id and o.id = any (v_ids)) <> 1)
    then raise exception 'BAD_ORDER'; end if;
    insert into public.order_items (order_id, restaurant_id, menu_item_id, name, options, quantity, unit_price)
      values (v_order, s.restaurant_id, m.id, m.name, v_names, v_qty, m.price + v_extra);
    v_prep := greatest(v_prep, m.prep_minutes);
  end loop;

  -- slowest dish, plus 5 minutes for every 4 orders already in the kitchen
  update public.orders set total = (select sum(line_total) from public.order_items where order_id = v_order),
    dishes_total = (select sum(line_total) from public.order_items where order_id = v_order),
    estimated_minutes = v_prep + (v_queue / 4) * 5 where id = v_order;
  return jsonb_build_object('orderId', v_order);
end $$;

revoke all on function public.place_order(uuid, uuid, jsonb, text) from public;
grant execute on function public.place_order(uuid, uuid, jsonb, text) to anon, authenticated;
