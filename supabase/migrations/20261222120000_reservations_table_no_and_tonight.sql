-- 1. Reservations show the table number, not only the table's id, so the dashboard is easy to read.
--    Kept in step with table_id by a trigger.
alter table public.reservations add column if not exists table_no integer;

create or replace function private.reservation_table_no() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select t.number into new.table_no from public.dining_tables t where t.id = new.table_id;
  return new;
end $$;

drop trigger if exists reservation_table_no on public.reservations;
create trigger reservation_table_no before insert or update of table_id on public.reservations
  for each row execute function private.reservation_table_no();

update public.reservations v set table_no = t.number from public.dining_tables t where t.id = v.table_id and v.table_no is distinct from t.number;

-- 2. Live map: a table shows "Reserved" from the moment it is booked until the booking time plus the hold.
--    The old 12 hour window missed bookings made in the morning for tonight (for example 4 AM for 8:30 PM).
--    Now any booking in the next 24 hours counts.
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
                     and rv.starts_at between now() - make_interval(mins => rv.hold_minutes) and now() + interval '24 hours' order by rv.starts_at limit 1) r on true
  where b.slug = p_branch and t.is_active
  order by t.number;
$$;

-- 3. Table QR test: the website page /t/<qr_token> opens the visit. It needs the table number and branch back.
create or replace function public.open_table_web(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare t public.dining_tables; b public.branches; v_key uuid;
begin
  select d.* into t from public.dining_tables d join public.restaurants r on r.id = d.restaurant_id
  where d.qr_token = p_token and d.is_active and r.is_active;
  if t.id is null then return null; end if;
  select * into b from public.branches where id = t.branch_id;
  insert into public.table_sessions (restaurant_id, branch_id, table_id) values (t.restaurant_id, t.branch_id, t.id)
    on conflict (table_id) where status <> 'closed' do nothing;
  select guest_key into v_key from public.table_sessions where table_id = t.id and status <> 'closed';
  return jsonb_build_object('guestKey', v_key, 'table', t.number, 'area', t.area, 'seats', t.seats, 'branch', b.name, 'branchSlug', b.slug);
end $$;
revoke all on function public.open_table_web from public;
grant execute on function public.open_table_web to anon, authenticated;
