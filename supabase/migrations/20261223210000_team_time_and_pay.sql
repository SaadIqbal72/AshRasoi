-- Team time and pay for the RestoraOS dashboard: attendance (clock in and out with the staff PIN),
-- shifts, leave and payroll. Pakistan time. The tables are reached through these functions only.
--
-- Who may do what (same rules as the Team screen):
--  * Anyone on the team can clock in and out with their own PIN, see who is in, and see the shift plan.
--  * Owners and managers fix times, plan shifts, decide leave and run payroll.
--  * A manager handles cashiers, waiters, chefs and riders only, in their own branch.
--    The time and pay of owners and managers is for an owner.
-- Records are kept when someone leaves the team (no link that would delete them); payslips keep the name.

-- ---------- tables
create table if not exists public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid references public.branches on delete set null,
  user_id uuid not null,
  clock_in timestamptz not null,
  clock_out timestamptz,
  break_minutes integer not null default 0 check (break_minutes between 0 and 600),
  note text not null default '' check (length(note) <= 200),
  source text not null default 'pin' check (source in ('pin', 'manager')),
  created_by uuid,
  edited_by uuid,
  created_at timestamptz not null default now(),
  check (clock_out is null or (clock_out > clock_in and clock_out - clock_in <= interval '24 hours'))
);
create unique index if not exists staff_attendance_one_open on public.staff_attendance (restaurant_id, user_id) where clock_out is null;
create index if not exists staff_attendance_time_idx on public.staff_attendance (restaurant_id, clock_in);

create table if not exists public.staff_rota (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  user_id uuid not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  station text not null default '' check (length(station) <= 40),
  note text not null default '' check (length(note) <= 200),
  created_by uuid,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at and ends_at - starts_at <= interval '16 hours')
);
create index if not exists staff_rota_time_idx on public.staff_rota (branch_id, starts_at);

create table if not exists public.staff_leave (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  user_id uuid not null,
  kind text not null check (kind in ('annual', 'sick', 'unpaid', 'other')),
  from_date date not null,
  to_date date not null,
  note text not null default '' check (length(note) <= 300),
  status text not null default 'requested' check (status in ('requested', 'approved', 'declined', 'cancelled')),
  created_by uuid,
  decided_by uuid,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  check (to_date >= from_date and to_date - from_date <= 60)
);
create index if not exists staff_leave_dates_idx on public.staff_leave (restaurant_id, from_date);

create table if not exists public.staff_pay (
  restaurant_id uuid not null references public.restaurants on delete cascade,
  user_id uuid not null,
  kind text not null check (kind in ('monthly', 'daily', 'hourly')),
  amount numeric(12,2) not null check (amount >= 0),
  updated_by uuid,
  updated_at timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);

create table if not exists public.payroll_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  user_id uuid not null,
  month date not null check (extract(day from month) = 1),
  kind text not null check (kind in ('bonus', 'deduction', 'advance')),
  amount numeric(12,2) not null check (amount > 0),
  note text not null default '' check (length(note) <= 120),
  created_by uuid,
  created_at timestamptz not null default now()
);
create index if not exists payroll_items_month_idx on public.payroll_items (restaurant_id, month);

create table if not exists public.payslips (
  id uuid primary key default gen_random_uuid(),
  slip_no bigint generated always as identity (start with 1001) unique,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  user_id uuid not null,
  name text not null,
  role text not null,
  month date not null check (extract(day from month) = 1),
  pay_kind text not null,
  rate numeric(12,2) not null,
  hours numeric(8,2) not null default 0,
  days integer not null default 0,
  unpaid_days integer not null default 0,
  base numeric(12,2) not null,
  leave_cut numeric(12,2) not null default 0,
  bonus numeric(12,2) not null default 0,
  deduction numeric(12,2) not null default 0,
  advance numeric(12,2) not null default 0,
  net numeric(12,2) not null,
  method text not null check (method in ('cash', 'bank', 'wallet')),
  paid_at timestamptz not null default now(),
  paid_by uuid,
  unique (restaurant_id, user_id, month)
);

do $$ declare r text; begin
  foreach r in array array['staff_attendance', 'staff_rota', 'staff_leave', 'staff_pay', 'payroll_items', 'payslips'] loop
    execute format('alter table public.%I enable row level security', r);
    execute format('revoke all on public.%I from anon, authenticated', r);
  end loop;
end $$;

-- ---------- helpers
-- Can the person calling manage this team member's time, shifts, leave and pay?
create or replace function private.can_manage(p_restaurant uuid, p_user uuid) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare me public.staff; t public.staff;
begin
  select * into me from public.staff where user_id = auth.uid() and restaurant_id = p_restaurant;
  if me.role is null or me.role not in ('owner', 'manager') then return false; end if;
  if me.role = 'owner' then return true; end if;
  select * into t from public.staff where user_id = p_user and restaurant_id = p_restaurant;
  if t.user_id is null or t.role in ('owner', 'manager') then return false; end if;
  return me.branch_id is null or t.branch_id is null or t.branch_id = me.branch_id;
end $$;

create or replace function private.is_boss(p_restaurant uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.has_role(p_restaurant, array['owner', 'manager']::public.staff_role[]);
$$;

create or replace function private.staff_name(p_restaurant uuid, p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select full_name from public.staff where restaurant_id = p_restaurant and user_id = p_user), 'Former team member');
$$;

-- Team members of a branch, for every screen here. canManage: whether the caller may change their time and pay.
create or replace function private.team_list(p_restaurant uuid, p_branch uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('userId', s.user_id, 'name', s.full_name, 'role', s.role, 'station', s.station,
      'branchId', s.branch_id, 'hasPin', exists (select 1 from private.staff_pins p where p.user_id = s.user_id and p.restaurant_id = s.restaurant_id),
      'canManage', private.can_manage(p_restaurant, s.user_id), 'isMe', s.user_id = auth.uid())
    order by case s.role when 'manager' then 1 when 'cashier' then 2 when 'waiter' then 3 when 'chef' then 4 when 'rider' then 5 else 6 end, s.full_name), '[]')
  from public.staff s where s.restaurant_id = p_restaurant and (p_branch is null or s.branch_id is null or s.branch_id = p_branch);
$$;

create or replace function private.attendance_json(a public.staff_attendance) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', a.id, 'userId', a.user_id, 'name', private.staff_name(a.restaurant_id, a.user_id), 'branchId', a.branch_id,
    'in', a.clock_in, 'out', a.clock_out, 'break', a.break_minutes, 'note', a.note, 'source', a.source,
    'minutes', case when a.clock_out is null then null else round(extract(epoch from (a.clock_out - a.clock_in)) / 60) - a.break_minutes end);
$$;

create or replace function private.rota_json(r public.staff_rota) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', r.id, 'userId', r.user_id, 'name', private.staff_name(r.restaurant_id, r.user_id), 'startsAt', r.starts_at, 'endsAt', r.ends_at,
    'station', r.station, 'note', r.note);
$$;

create or replace function private.leave_json(l public.staff_leave) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', l.id, 'userId', l.user_id, 'name', private.staff_name(l.restaurant_id, l.user_id), 'kind', l.kind,
    'from', l.from_date, 'to', l.to_date, 'days', l.to_date - l.from_date + 1, 'note', l.note, 'status', l.status, 'createdAt', l.created_at,
    'decidedBy', case when l.decided_by is null then null else private.staff_name(l.restaurant_id, l.decided_by) end);
$$;

-- ---------- 1. attendance
-- Clock in or out with your PIN. The PIN check is the one the shared till uses (5 wrong tries lock you for 5 minutes).
-- A clock-in left open for more than 16 hours is closed at 16 hours with a note, and this tap starts a new day.
-- Returns action 'in', 'out', or 'already' (tapped again within 2 minutes of clocking in).
create or replace function public.dash_clock(p_branch uuid, p_user uuid, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare ok jsonb; v_r uuid; e public.staff_attendance; v_fixed boolean := false;
begin
  ok := public.dash_check_pin(p_branch, p_user, p_pin);
  if not coalesce((ok->>'ok')::boolean, false) then return ok; end if;
  select restaurant_id into v_r from public.branches where id = p_branch;
  select * into e from public.staff_attendance where restaurant_id = v_r and user_id = p_user and clock_out is null for update;
  if e.id is not null and now() - e.clock_in > interval '16 hours' then
    update public.staff_attendance set clock_out = clock_in + interval '16 hours', note = left(trim(note || ' No clock-out, please check the time.'), 200)
      where id = e.id;
    e := null; v_fixed := true;
  end if;
  if e.id is null then
    insert into public.staff_attendance (restaurant_id, branch_id, user_id, clock_in, source, created_by)
    values (v_r, p_branch, p_user, now(), 'pin', auth.uid()) returning * into e;
    return jsonb_build_object('ok', true, 'action', 'in', 'name', ok->>'name', 'entry', private.attendance_json(e), 'fixedOld', v_fixed);
  end if;
  -- a second tap straight after clocking in (a double tap on the keypad) does not clock them out
  if now() - e.clock_in < interval '2 minutes' then
    return jsonb_build_object('ok', true, 'action', 'already', 'name', ok->>'name', 'entry', private.attendance_json(e));
  end if;
  update public.staff_attendance set clock_out = now() where id = e.id returning * into e;
  return jsonb_build_object('ok', true, 'action', 'out', 'name', ok->>'name', 'entry', private.attendance_json(e));
end $$;

-- Who works here, who is in now, today's shifts and leave. Owners and managers also get the time sheet for the range.
create or replace function public.dash_attendance(p_branch uuid, p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch); v_day timestamptz := private.service_day_start(); v_boss boolean;
  v_today date := (private.service_day_start() at time zone 'Asia/Karachi')::date;
begin
  if p_to <= p_from or p_to - p_from > interval '62 days' then raise exception 'Pick a shorter range of days'; end if;
  v_boss := private.is_boss(v_r);
  return jsonb_build_object(
    'boss', v_boss, 'dayStart', v_day,
    'staff', private.team_list(v_r, p_branch),
    'open', (select coalesce(jsonb_agg(private.attendance_json(a) order by a.clock_in), '[]') from public.staff_attendance a where a.restaurant_id = v_r and a.clock_out is null),
    'today', (select coalesce(jsonb_agg(private.attendance_json(a) order by a.clock_in), '[]') from public.staff_attendance a
      where a.restaurant_id = v_r and a.clock_in >= v_day and a.clock_in < v_day + interval '1 day'),
    'entries', case when v_boss then (select coalesce(jsonb_agg(private.attendance_json(a) order by a.clock_in desc), '[]') from public.staff_attendance a
      where a.restaurant_id = v_r and (a.branch_id is null or a.branch_id = p_branch) and a.clock_in >= p_from and a.clock_in < p_to) else '[]'::jsonb end,
    'shifts', (select coalesce(jsonb_agg(private.rota_json(r) order by r.starts_at), '[]') from public.staff_rota r
      where r.branch_id = p_branch and r.starts_at < v_day + interval '1 day' and r.ends_at > v_day),
    'leave', (select coalesce(jsonb_agg(private.leave_json(l)), '[]') from public.staff_leave l
      where l.restaurant_id = v_r and l.status = 'approved' and v_today between l.from_date and l.to_date)
  );
end $$;

-- Owner or manager adds or fixes a time (forgot to clock in, wrong time, break).
create or replace function public.dash_attendance_save(p_id uuid, p_branch uuid, p_user uuid, p_in timestamptz, p_out timestamptz,
  p_break int default 0, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch); e public.staff_attendance;
begin
  if p_id is not null then
    select * into e from public.staff_attendance where id = p_id and restaurant_id = v_r for update;
    if e.id is null then raise exception 'Time not found'; end if;
    p_user := e.user_id;
  end if;
  if not private.can_manage(v_r, p_user) then raise exception 'Only an owner or this person''s manager can change their time' using errcode = '42501'; end if;
  if p_in is null or p_in > now() + interval '5 minutes' then raise exception 'Clock-in cannot be in the future'; end if;
  if p_out is not null and (p_out <= p_in or p_out - p_in > interval '24 hours') then raise exception 'Clock-out must be after clock-in, within 24 hours'; end if;
  if p_out is not null and p_out > now() + interval '5 minutes' then raise exception 'Clock-out cannot be in the future'; end if;
  if coalesce(p_break, 0) < 0 or (p_out is not null and coalesce(p_break, 0) >= extract(epoch from (p_out - p_in)) / 60) then raise exception 'The break is longer than the time worked'; end if;
  if exists (select 1 from public.staff_attendance x where x.restaurant_id = v_r and x.user_id = p_user and x.id is distinct from p_id
      and tstzrange(x.clock_in, coalesce(x.clock_out, now())) && tstzrange(p_in, coalesce(p_out, now()))) then
    raise exception 'This overlaps another time for them';
  end if;
  if p_id is null then
    insert into public.staff_attendance (restaurant_id, branch_id, user_id, clock_in, clock_out, break_minutes, note, source, created_by, edited_by)
    values (v_r, p_branch, p_user, p_in, p_out, coalesce(p_break, 0), left(coalesce(p_note, ''), 200), 'manager', auth.uid(), auth.uid()) returning * into e;
  else
    update public.staff_attendance set clock_in = p_in, clock_out = p_out, break_minutes = coalesce(p_break, 0), note = left(coalesce(p_note, ''), 200), edited_by = auth.uid()
      where id = p_id returning * into e;
  end if;
  return private.attendance_json(e);
exception when unique_violation then
  raise exception 'They are already clocked in. Clock them out first.' using errcode = '23505';
end $$;

create or replace function public.dash_attendance_delete(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.staff_attendance;
begin
  select * into e from public.staff_attendance where id = p_id;
  if e.id is null then return; end if;
  if not private.can_manage(e.restaurant_id, e.user_id) then raise exception 'Only an owner or this person''s manager can remove their time' using errcode = '42501'; end if;
  delete from public.staff_attendance where id = p_id;
end $$;

-- ---------- 2. shifts
create or replace function public.dash_rota(p_branch uuid, p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch);
begin
  if p_to <= p_from or p_to - p_from > interval '35 days' then raise exception 'Pick a shorter range of days'; end if;
  return jsonb_build_object(
    'boss', private.is_boss(v_r),
    'staff', private.team_list(v_r, p_branch),
    'shifts', (select coalesce(jsonb_agg(private.rota_json(r) order by r.starts_at), '[]') from public.staff_rota r
      where r.branch_id = p_branch and r.starts_at >= p_from and r.starts_at < p_to),
    'leave', (select coalesce(jsonb_agg(private.leave_json(l) order by l.from_date), '[]') from public.staff_leave l
      where l.restaurant_id = v_r and l.status in ('requested', 'approved')
        and l.from_date <= (p_to at time zone 'Asia/Karachi')::date and l.to_date >= (p_from at time zone 'Asia/Karachi')::date),
    'requests', (select coalesce(jsonb_agg(private.leave_json(l) order by l.from_date), '[]') from public.staff_leave l
      where l.restaurant_id = v_r and l.status = 'requested' and l.to_date >= (now() at time zone 'Asia/Karachi')::date - 7)
  );
end $$;

create or replace function public.dash_rota_save(p_id uuid, p_branch uuid, p_user uuid, p_start timestamptz, p_end timestamptz,
  p_station text default '', p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch); r public.staff_rota; v_day date := (p_start at time zone 'Asia/Karachi')::date;
begin
  if p_id is not null then
    select * into r from public.staff_rota where id = p_id and branch_id = p_branch for update;
    if r.id is null then raise exception 'Shift not found'; end if;
    if not private.can_manage(v_r, r.user_id) then raise exception 'Only an owner or this person''s manager can change their shifts' using errcode = '42501'; end if;
  end if;
  if not private.can_manage(v_r, p_user) then raise exception 'Only an owner or this person''s manager can plan their shifts' using errcode = '42501'; end if;
  if not exists (select 1 from public.staff where restaurant_id = v_r and user_id = p_user) then raise exception 'This person is not on the team'; end if;
  if p_start is null or p_end is null or p_end <= p_start or p_end - p_start > interval '16 hours' then raise exception 'A shift ends after it starts, and lasts at most 16 hours'; end if;
  if exists (select 1 from public.staff_rota x where x.restaurant_id = v_r and x.user_id = p_user and x.id is distinct from p_id
      and tstzrange(x.starts_at, x.ends_at) && tstzrange(p_start, p_end)) then
    raise exception 'They already have a shift at that time';
  end if;
  if exists (select 1 from public.staff_leave l where l.restaurant_id = v_r and l.user_id = p_user and l.status = 'approved' and v_day between l.from_date and l.to_date) then
    raise exception 'They are on leave that day';
  end if;
  if p_id is null then
    insert into public.staff_rota (restaurant_id, branch_id, user_id, starts_at, ends_at, station, note, created_by)
    values (v_r, p_branch, p_user, p_start, p_end, left(btrim(coalesce(p_station, '')), 40), left(coalesce(p_note, ''), 200), auth.uid()) returning * into r;
  else
    update public.staff_rota set user_id = p_user, starts_at = p_start, ends_at = p_end, station = left(btrim(coalesce(p_station, '')), 40), note = left(coalesce(p_note, ''), 200)
      where id = p_id returning * into r;
  end if;
  return private.rota_json(r);
end $$;

create or replace function public.dash_rota_delete(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare r public.staff_rota;
begin
  select * into r from public.staff_rota where id = p_id;
  if r.id is null then return; end if;
  if not private.can_manage(r.restaurant_id, r.user_id) then raise exception 'Only an owner or this person''s manager can remove their shifts' using errcode = '42501'; end if;
  delete from public.staff_rota where id = p_id;
end $$;

-- Copy last week's shifts into the week starting p_week. Skips people you cannot manage, clashes and leave. Returns how many were copied.
create or replace function public.dash_rota_copy(p_branch uuid, p_week timestamptz) returns integer
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch, array['owner', 'manager']::public.staff_role[]); r public.staff_rota; n integer := 0;
begin
  for r in select * from public.staff_rota where branch_id = p_branch and starts_at >= p_week - interval '7 days' and starts_at < p_week order by starts_at loop
    continue when not private.can_manage(v_r, r.user_id);
    continue when not exists (select 1 from public.staff where restaurant_id = v_r and user_id = r.user_id);
    continue when exists (select 1 from public.staff_rota x where x.restaurant_id = v_r and x.user_id = r.user_id
      and tstzrange(x.starts_at, x.ends_at) && tstzrange(r.starts_at + interval '7 days', r.ends_at + interval '7 days'));
    continue when exists (select 1 from public.staff_leave l where l.restaurant_id = v_r and l.user_id = r.user_id and l.status = 'approved'
      and ((r.starts_at + interval '7 days') at time zone 'Asia/Karachi')::date between l.from_date and l.to_date);
    insert into public.staff_rota (restaurant_id, branch_id, user_id, starts_at, ends_at, station, note, created_by)
    values (v_r, p_branch, r.user_id, r.starts_at + interval '7 days', r.ends_at + interval '7 days', r.station, r.note, auth.uid());
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------- 3. leave
-- Owners and managers add leave for the people they manage (approved straight away). Anyone can ask for their own (waits for a yes).
create or replace function public.dash_leave_save(p_restaurant uuid, p_user uuid, p_kind text, p_from date, p_to date, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_boss boolean := private.can_manage(p_restaurant, p_user); l public.staff_leave;
begin
  if not v_boss and p_user is distinct from auth.uid() then raise exception 'You can only ask for your own leave' using errcode = '42501'; end if;
  if not exists (select 1 from public.staff where restaurant_id = p_restaurant and user_id = p_user) then raise exception 'This person is not on the team'; end if;
  if p_kind not in ('annual', 'sick', 'unpaid', 'other') then raise exception 'Pick the kind of leave'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 60 then raise exception 'Leave runs from one date to a later one, at most 61 days'; end if;
  if p_from < (now() at time zone 'Asia/Karachi')::date - 31 then raise exception 'That is too far back'; end if;
  if exists (select 1 from public.staff_leave x where x.restaurant_id = p_restaurant and x.user_id = p_user and x.status in ('requested', 'approved')
      and x.from_date <= p_to and x.to_date >= p_from) then
    raise exception 'They already have leave on some of these days';
  end if;
  insert into public.staff_leave (restaurant_id, user_id, kind, from_date, to_date, note, status, created_by, decided_by, decided_at)
  values (p_restaurant, p_user, p_kind, p_from, p_to, left(coalesce(p_note, ''), 300), case when v_boss then 'approved' else 'requested' end, auth.uid(),
          case when v_boss then auth.uid() end, case when v_boss then now() end)
  returning * into l;
  return private.leave_json(l);
end $$;

-- Approve, decline, or cancel. The person can cancel their own request.
create or replace function public.dash_leave_decide(p_id uuid, p_status text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.staff_leave;
begin
  select * into l from public.staff_leave where id = p_id for update;
  if l.id is null then raise exception 'Leave not found'; end if;
  if p_status not in ('approved', 'declined', 'cancelled') then raise exception 'Unknown step'; end if;
  if not private.can_manage(l.restaurant_id, l.user_id) and not (p_status = 'cancelled' and l.user_id = auth.uid() and l.status = 'requested') then
    raise exception 'Only an owner or this person''s manager can decide' using errcode = '42501';
  end if;
  if p_status in ('approved', 'declined') and l.status <> 'requested' then raise exception 'This leave was already decided'; end if;
  if p_status = 'cancelled' and l.status not in ('requested', 'approved') then raise exception 'This leave is already closed'; end if;
  update public.staff_leave set status = p_status, decided_by = auth.uid(), decided_at = now() where id = p_id returning * into l;
  return private.leave_json(l);
end $$;

-- ---------- 4. payroll
-- One person's pay for a month, worked out from their pay, finished clock times, unpaid leave and the extras.
create or replace function private.pay_calc(p_restaurant uuid, p_user uuid, p_month date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_from timestamptz := p_month::timestamp at time zone 'Asia/Karachi';
  v_to timestamptz := (p_month + interval '1 month')::timestamp at time zone 'Asia/Karachi';
  v_end date := (p_month + interval '1 month' - interval '1 day')::date;
  v_mdays int := extract(day from (p_month + interval '1 month' - interval '1 day'))::int;
  p public.staff_pay; v_min numeric; v_days int; v_unpaid int; v_bonus numeric; v_ded numeric; v_adv numeric; v_base numeric := 0; v_cut numeric := 0;
begin
  select * into p from public.staff_pay where restaurant_id = p_restaurant and user_id = p_user;
  select coalesce(sum(extract(epoch from (clock_out - clock_in)) / 60 - break_minutes), 0), count(distinct (clock_in at time zone 'Asia/Karachi')::date)
    into v_min, v_days from public.staff_attendance
    where restaurant_id = p_restaurant and user_id = p_user and clock_out is not null and clock_in >= v_from and clock_in < v_to;
  select coalesce(sum(least(to_date, v_end) - greatest(from_date, p_month) + 1), 0) into v_unpaid from public.staff_leave
    where restaurant_id = p_restaurant and user_id = p_user and status = 'approved' and kind = 'unpaid' and from_date <= v_end and to_date >= p_month;
  select coalesce(sum(amount) filter (where kind = 'bonus'), 0), coalesce(sum(amount) filter (where kind = 'deduction'), 0), coalesce(sum(amount) filter (where kind = 'advance'), 0)
    into v_bonus, v_ded, v_adv from public.payroll_items where restaurant_id = p_restaurant and user_id = p_user and month = p_month;
  if p.kind = 'monthly' then
    v_base := p.amount;
    v_cut := round(p.amount / v_mdays * least(v_unpaid, v_mdays));
  elsif p.kind = 'daily' then v_base := p.amount * v_days;
  elsif p.kind = 'hourly' then v_base := round(p.amount * v_min / 60);
  end if;
  return jsonb_build_object('payKind', p.kind, 'rate', p.amount, 'hours', round(v_min / 60, 2), 'days', v_days, 'unpaidDays', v_unpaid,
    'base', v_base, 'leaveCut', v_cut, 'bonus', v_bonus, 'deduction', v_ded, 'advance', v_adv,
    'net', greatest(0, v_base - v_cut + v_bonus - v_ded - v_adv));
end $$;

create or replace function private.slip_json(s public.payslips) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', s.id, 'no', s.slip_no, 'userId', s.user_id, 'name', s.name, 'role', s.role, 'month', s.month, 'payKind', s.pay_kind, 'rate', s.rate,
    'hours', s.hours, 'days', s.days, 'unpaidDays', s.unpaid_days, 'base', s.base, 'leaveCut', s.leave_cut, 'bonus', s.bonus, 'deduction', s.deduction,
    'advance', s.advance, 'net', s.net, 'method', s.method, 'paidAt', s.paid_at, 'paidBy', case when s.paid_by is null then null else private.staff_name(s.restaurant_id, s.paid_by) end);
$$;

-- The month's payroll for everyone the caller manages.
create or replace function public.dash_payroll(p_restaurant uuid, p_month date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_month date := date_trunc('month', p_month)::date;
begin
  if not private.is_boss(p_restaurant) then raise exception 'Only owners and managers can see payroll' using errcode = '42501'; end if;
  return jsonb_build_object(
    'month', v_month,
    'isOwner', private.has_role(p_restaurant, array['owner']::public.staff_role[]),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('userId', s.user_id, 'name', s.full_name, 'role', s.role, 'branch', b.name,
        'pay', (select jsonb_build_object('kind', p.kind, 'amount', p.amount) from public.staff_pay p where p.restaurant_id = s.restaurant_id and p.user_id = s.user_id),
        'calc', private.pay_calc(s.restaurant_id, s.user_id, v_month),
        'slip', (select private.slip_json(x) from public.payslips x where x.restaurant_id = s.restaurant_id and x.user_id = s.user_id and x.month = v_month),
        'items', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'kind', i.kind, 'amount', i.amount, 'note', i.note, 'at', i.created_at) order by i.created_at), '[]')
          from public.payroll_items i where i.restaurant_id = s.restaurant_id and i.user_id = s.user_id and i.month = v_month))
      order by case s.role when 'owner' then 1 when 'manager' then 2 when 'cashier' then 3 when 'waiter' then 4 when 'chef' then 5 else 6 end, s.full_name), '[]')
      from public.staff s left join public.branches b on b.id = s.branch_id
      where s.restaurant_id = p_restaurant and private.can_manage(p_restaurant, s.user_id))
  );
end $$;

create or replace function public.dash_set_pay(p_restaurant uuid, p_user uuid, p_kind text, p_amount numeric) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_manage(p_restaurant, p_user) then raise exception 'Only an owner or this person''s manager can set their pay' using errcode = '42501'; end if;
  if p_kind not in ('monthly', 'daily', 'hourly') then raise exception 'Pick monthly, daily or hourly'; end if;
  if p_amount is null or p_amount < 0 or p_amount > 10000000 then raise exception 'Check the amount'; end if;
  insert into public.staff_pay (restaurant_id, user_id, kind, amount, updated_by) values (p_restaurant, p_user, p_kind, round(p_amount, 2), auth.uid())
  on conflict (restaurant_id, user_id) do update set kind = excluded.kind, amount = excluded.amount, updated_by = excluded.updated_by, updated_at = now();
  return jsonb_build_object('kind', p_kind, 'amount', round(p_amount, 2));
end $$;

-- Bonus, deduction or advance for a month that is not paid yet.
create or replace function public.dash_pay_item(p_restaurant uuid, p_user uuid, p_month date, p_kind text, p_amount numeric, p_note text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_month date := date_trunc('month', p_month)::date; i public.payroll_items;
begin
  if not private.can_manage(p_restaurant, p_user) then raise exception 'Only an owner or this person''s manager can change their pay' using errcode = '42501'; end if;
  if p_kind not in ('bonus', 'deduction', 'advance') then raise exception 'Pick bonus, deduction or advance'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 10000000 then raise exception 'Check the amount'; end if;
  if exists (select 1 from public.payslips where restaurant_id = p_restaurant and user_id = p_user and month = v_month) then raise exception 'This month is already paid'; end if;
  insert into public.payroll_items (restaurant_id, user_id, month, kind, amount, note, created_by)
  values (p_restaurant, p_user, v_month, p_kind, round(p_amount, 2), left(coalesce(p_note, ''), 120), auth.uid()) returning * into i;
  return jsonb_build_object('id', i.id, 'kind', i.kind, 'amount', i.amount, 'note', i.note);
end $$;

create or replace function public.dash_pay_item_delete(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare i public.payroll_items;
begin
  select * into i from public.payroll_items where id = p_id;
  if i.id is null then return; end if;
  if not private.can_manage(i.restaurant_id, i.user_id) then raise exception 'Only an owner or this person''s manager can change their pay' using errcode = '42501'; end if;
  if exists (select 1 from public.payslips where restaurant_id = i.restaurant_id and user_id = i.user_id and month = i.month) then raise exception 'This month is already paid'; end if;
  delete from public.payroll_items where id = p_id;
end $$;

-- Pay someone for a month: the figures are worked out here and kept on the payslip.
create or replace function public.dash_pay(p_restaurant uuid, p_user uuid, p_month date, p_method text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_month date := date_trunc('month', p_month)::date; c jsonb; s public.staff; x public.payslips;
begin
  if not private.can_manage(p_restaurant, p_user) then raise exception 'Only an owner or this person''s manager can pay them' using errcode = '42501'; end if;
  if p_method not in ('cash', 'bank', 'wallet') then raise exception 'Pick how you paid'; end if;
  if v_month > date_trunc('month', now() at time zone 'Asia/Karachi')::date then raise exception 'You cannot pay a month that has not started'; end if;
  select * into s from public.staff where restaurant_id = p_restaurant and user_id = p_user;
  if s.user_id is null then raise exception 'This person is not on the team'; end if;
  c := private.pay_calc(p_restaurant, p_user, v_month);
  if c->>'payKind' is null then raise exception 'Set their pay first'; end if;
  insert into public.payslips (restaurant_id, user_id, name, role, month, pay_kind, rate, hours, days, unpaid_days, base, leave_cut, bonus, deduction, advance, net, method, paid_by)
  values (p_restaurant, p_user, s.full_name, s.role::text, v_month, c->>'payKind', (c->>'rate')::numeric, (c->>'hours')::numeric, (c->>'days')::int, (c->>'unpaidDays')::int,
          (c->>'base')::numeric, (c->>'leaveCut')::numeric, (c->>'bonus')::numeric, (c->>'deduction')::numeric, (c->>'advance')::numeric, (c->>'net')::numeric, p_method, auth.uid())
  returning * into x;
  return private.slip_json(x);
exception when unique_violation then
  raise exception 'This month is already paid' using errcode = '23505';
end $$;

-- Undo a payment made by mistake. Owners only.
create or replace function public.dash_unpay(p_slip uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare x public.payslips;
begin
  select * into x from public.payslips where id = p_slip;
  if x.id is null then return; end if;
  if not private.has_role(x.restaurant_id, array['owner']::public.staff_role[]) then raise exception 'Only an owner can undo a payment' using errcode = '42501'; end if;
  delete from public.payslips where id = p_slip;
end $$;

-- ---------- grants
revoke all on function private.can_manage(uuid, uuid), private.is_boss(uuid), private.staff_name(uuid, uuid), private.team_list(uuid, uuid),
  private.attendance_json(public.staff_attendance), private.rota_json(public.staff_rota), private.leave_json(public.staff_leave),
  private.pay_calc(uuid, uuid, date), private.slip_json(public.payslips) from public, anon;
grant execute on function private.can_manage(uuid, uuid), private.is_boss(uuid), private.staff_name(uuid, uuid), private.team_list(uuid, uuid),
  private.attendance_json(public.staff_attendance), private.rota_json(public.staff_rota), private.leave_json(public.staff_leave),
  private.pay_calc(uuid, uuid, date), private.slip_json(public.payslips) to authenticated;
do $$ declare f text; begin
  foreach f in array array['dash_clock(uuid,uuid,text)', 'dash_attendance(uuid,timestamptz,timestamptz)', 'dash_attendance_save(uuid,uuid,uuid,timestamptz,timestamptz,int,text)',
    'dash_attendance_delete(uuid)', 'dash_rota(uuid,timestamptz,timestamptz)', 'dash_rota_save(uuid,uuid,uuid,timestamptz,timestamptz,text,text)', 'dash_rota_delete(uuid)',
    'dash_rota_copy(uuid,timestamptz)', 'dash_leave_save(uuid,uuid,text,date,date,text)', 'dash_leave_decide(uuid,text)', 'dash_payroll(uuid,date)',
    'dash_set_pay(uuid,uuid,text,numeric)', 'dash_pay_item(uuid,uuid,date,text,numeric,text)', 'dash_pay_item_delete(uuid)', 'dash_pay(uuid,uuid,date,text)', 'dash_unpay(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
