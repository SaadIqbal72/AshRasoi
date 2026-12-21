-- Live map rules:
--  * People show only at tables with an open visit. A visit opens when a guest scans the table QR code
--    (open_table) and closes when the cashier closes the bill (close_table).
--  * A table shows "Reserved" from the moment it is booked until the booking time plus the hold,
--    for bookings in the next 12 hours (tonight), not only the last 2 hours.
create or replace function public.get_live_tables(p_restaurant text, p_branch text)
returns table (table_no integer, floor_level smallint, seats integer, area text, status text, free_in_minutes integer, reserved_for timestamptz)
language sql stable security definer set search_path = '' as $$
  select t.number, f.level, t.seats, t.area,
    case
      when s.id is not null and s.status = 'bill_requested' then 'soon'
      when s.id is not null then 'seated'
      when r.id is not null then 'reserved'
      else 'free'
    end,
    case when s.status = 'bill_requested' then 10 end,
    r.starts_at
  from public.dining_tables t
  join public.branches b on b.id = t.branch_id
  join public.restaurants x on x.id = b.restaurant_id and x.slug = p_restaurant
  left join public.floors f on f.id = t.floor_id
  left join lateral (select ts.id, ts.status from public.table_sessions ts where ts.table_id = t.id and ts.status <> 'closed' limit 1) s on true
  left join lateral (select rv.id, rv.starts_at from public.reservations rv where rv.table_id = t.id and rv.status in ('pending','confirmed')
                     and rv.starts_at between now() - make_interval(mins => rv.hold_minutes) and now() + interval '12 hours' order by rv.starts_at limit 1) r on true
  where b.slug = p_branch and t.is_active
  order by t.number;
$$;
