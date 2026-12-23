-- The owner's Dashboard (home) for one branch: today so far against yesterday and last week, what needs a look,
-- the floor, the kitchen, bookings, who is working, and every branch side by side. Owners and managers only.

create or replace function public.dash_home(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
  v_day date := private.pk_date();
  v_a timestamptz := private.pk_at(v_day);
  v_now timestamptz := now();
begin
  return (
    with o as (select * from public.orders where branch_id = p_branch and placed_at >= v_a - interval '7 days' and status <> 'cancelled'),
    t as (select * from o where placed_at >= v_a),
    y as (select * from o where placed_at >= v_a - interval '1 day' and placed_at < v_now - interval '1 day'),
    w as (select * from o where placed_at >= v_a - interval '7 days' and placed_at < v_a - interval '6 days')
    select jsonb_build_object(
      'today', v_day, 'now', v_now,
      'sales', (select coalesce(sum(total), 0) from t),
      'salesYesterday', (select coalesce(sum(total), 0) from y),
      'orders', (select count(*) from t),
      'ordersYesterday', (select count(*) from y),
      'guests', (select coalesce(sum(coalesce(guests, 0)), 0) from t where service = 'dine_in'),
      'byService', (select jsonb_build_object(
          'dine_in', coalesce(sum(total) filter (where service = 'dine_in'), 0),
          'pickup', coalesce(sum(total) filter (where service = 'pickup'), 0),
          'delivery', coalesce(sum(total) filter (where service = 'delivery'), 0)) from t),
      'byHour', (select jsonb_agg(jsonb_build_object('hour', h,
          'today', (select coalesce(sum(total), 0) from t where extract(hour from placed_at at time zone 'Asia/Karachi') = h),
          'lastWeek', (select coalesce(sum(total), 0) from w where extract(hour from placed_at at time zone 'Asia/Karachi') = h)) order by h)
        from generate_series(0, 23) h),
      'lastWeekTotal', (select coalesce(sum(total), 0) from w),
      'top', (select coalesce(jsonb_agg(x order by x.qty desc, x.sales desc), '[]'::jsonb) from (
          select oi.name, m.image_url image, sum(oi.quantity) qty, sum(oi.line_total) sales
          from public.order_items oi join t on t.id = oi.order_id left join public.menu_items m on m.id = oi.menu_item_id
          group by oi.name, m.image_url order by sum(oi.quantity) desc limit 5) x),
      'recent', (select coalesce(jsonb_agg(x order by x.at desc), '[]'::jsonb) from (
          select o2.id, o2.order_no no, o2.status, o2.service, o2.table_no "table", o2.total, o2.placed_at at, o2.customer_name customer
          from public.orders o2 where o2.branch_id = p_branch and o2.placed_at >= v_a order by o2.placed_at desc limit 6) x),
      'kitchen', (select jsonb_build_object(
          'new', count(*) filter (where status = 'new'),
          'cooking', count(*) filter (where status in ('accepted', 'cooking')),
          'ready', count(*) filter (where status = 'ready'),
          'late', count(*) filter (where status in ('accepted', 'cooking') and placed_at + make_interval(mins => coalesce(estimated_minutes, 20)) < v_now))
        from public.orders where branch_id = p_branch and placed_at >= v_a - interval '12 hours'),
      'tables', jsonb_build_object(
          'total', (select count(*) from public.dining_tables where branch_id = p_branch and is_active),
          'busy', (select count(distinct table_id) from public.table_sessions where branch_id = p_branch and status <> 'closed')),
      'bookings', (select jsonb_build_object(
          'count', count(*), 'guests', coalesce(sum(party_size), 0),
          'next', coalesce((select jsonb_agg(x order by x.at) from (
              select r.id, r.guest_name name, r.party_size party, r.starts_at at, r.table_no "table", r.status
              from public.reservations r where r.branch_id = p_branch and r.status in ('pending', 'confirmed')
                and r.starts_at >= v_now - interval '30 minutes' and r.starts_at < v_a + interval '1 day' order by r.starts_at limit 5) x), '[]'::jsonb))
        from public.reservations where branch_id = p_branch and status not in ('cancelled', 'no_show') and starts_at >= v_a and starts_at < v_a + interval '1 day'),
      'waitlist', (select count(*) from public.host_waitlist where branch_id = p_branch and status in ('waiting', 'called')),
      'staff', (select jsonb_build_object(
          'on', count(*),
          'people', coalesce(jsonb_agg(jsonb_build_object('name', coalesce(s.full_name, 'Staff'), 'role', s.role, 'since', a.clock_in) order by a.clock_in), '[]'::jsonb))
        from public.staff_attendance a left join public.staff s on s.user_id = a.user_id and s.restaurant_id = a.restaurant_id
        where a.branch_id = p_branch and a.clock_out is null and a.clock_in > v_now - interval '20 hours'),
      'rota', (select count(distinct user_id) from public.staff_rota where branch_id = p_branch and starts_at >= v_a and starts_at < v_a + interval '1 day'),
      'attention', jsonb_build_object(
          'lowStock', (select count(*) from private.stock_levels(p_branch) lv join public.stock_items i on i.id = lv.item_id where lv.on_hand <= 0 or (i.par > 0 and lv.on_hand <= i.par)),
          'unpaid', (select coalesce(sum(amount), 0) from public.expenses where branch_id = p_branch and paid_from = 'unpaid'),
          'chats', (select count(*) from public.bell_chats where branch_id = p_branch and status = 'with_staff'),
          'messages', (select count(*) from public.guest_messages where branch_id = p_branch and not is_handled),
          'enquiries', (select count(*) from public.event_bookings where branch_id = p_branch and stage = 'talking'),
          'pending', (select count(*) from public.reservations where branch_id = p_branch and status = 'pending' and starts_at >= v_now),
          'deliveries', (select count(*) from public.purchase_orders where branch_id = p_branch and status = 'ordered' and expected_on <= v_day)),
      'branches', (select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name, 'open', b.is_open,
            'sales', (select coalesce(sum(total), 0) from public.orders where branch_id = b.id and status <> 'cancelled' and placed_at >= v_a),
            'orders', (select count(*) from public.orders where branch_id = b.id and status <> 'cancelled' and placed_at >= v_a)) order by b.sort, b.name), '[]'::jsonb)
        from public.branches b where b.restaurant_id = v_r)
    )
  );
end $$;

revoke all on function public.dash_home from public, anon;
grant execute on function public.dash_home to authenticated;
