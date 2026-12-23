-- Host stand (bookings and the walk-in waiting list) and events, for the RestoraOS dashboard.
-- Staff only. The two new tables are reached through these functions, never directly.
-- Times are Pakistan time. A service day runs from 6 AM to 6 AM, because the restaurant is open past midnight.

-- ---------- 1. walk-in waiting list kept at the host stand
create table if not exists public.host_waitlist (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  name text not null check (length(name) between 1 and 80),
  phone text check (phone ~ '^[0-9 +()-]{7,20}$'),
  party integer not null check (party between 1 and 40),
  quoted_minutes integer not null default 15 check (quoted_minutes between 0 and 240),
  note text not null default '' check (length(note) <= 200),
  status text not null default 'waiting' check (status in ('waiting', 'called', 'seated', 'left')),
  source text not null default 'walk_in' check (source in ('walk_in', 'phone', 'website')),
  table_no integer,
  added_at timestamptz not null default now(),
  called_at timestamptz,
  done_at timestamptz,
  added_by uuid
);
create index if not exists host_waitlist_branch_idx on public.host_waitlist (branch_id, added_at);

-- ---------- 2. events: from the first call to the night itself
create table if not exists public.event_bookings (
  id uuid primary key default gen_random_uuid(),
  event_no bigint generated always as identity (start with 501) unique,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid references public.branches on delete set null,
  enquiry_id uuid references public.guest_messages on delete set null,
  package_id uuid references public.event_packages on delete set null,
  name text not null check (length(name) between 2 and 80),
  phone text not null check (phone ~ '^[0-9 +()-]{7,20}$'),
  kind text not null default 'Other' check (length(kind) between 1 and 40),
  starts_at timestamptz,
  ends_at timestamptz,
  guests integer check (guests between 1 and 2000),
  area text not null default '' check (length(area) <= 60),
  quote numeric(12,2) check (quote >= 0),
  deposit numeric(12,2) not null default 0 check (deposit >= 0),
  stage text not null default 'talking' check (stage in ('talking', 'quoted', 'booked', 'done', 'lost')),
  notes text not null default '' check (length(notes) <= 1000),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create index if not exists event_bookings_restaurant_idx on public.event_bookings (restaurant_id, stage, starts_at);

alter table public.host_waitlist enable row level security;
alter table public.event_bookings enable row level security;
revoke all on public.host_waitlist, public.event_bookings from anon, authenticated;

-- ---------- helpers
create or replace function private.service_day_start() returns timestamptz
language sql stable set search_path = '' as $$
  select (date_trunc('day', (now() at time zone 'Asia/Karachi') - interval '6 hours') + interval '6 hours') at time zone 'Asia/Karachi';
$$;

create or replace function private.reservation_json(r public.reservations) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', r.id, 'no', r.booking_no, 'table', t.number, 'area', t.area, 'seats', t.seats, 'floor', coalesce(f.name, 'Ground floor'),
    'name', r.guest_name, 'phone', r.guest_phone, 'email', r.guest_email, 'party', r.party_size,
    'startsAt', r.starts_at, 'endsAt', r.ends_at, 'hold', r.hold_minutes, 'occasion', r.occasion, 'notes', r.notes,
    'status', r.status, 'channel', r.channel, 'createdAt', r.created_at,
    'tableBusy', exists (select 1 from public.table_sessions s where s.table_id = r.table_id and s.status <> 'closed'))
  from public.dining_tables t left join public.floors f on f.id = t.floor_id where t.id = r.table_id;
$$;

create or replace function private.wait_json(w public.host_waitlist) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', w.id, 'name', w.name, 'phone', w.phone, 'party', w.party, 'quoted', w.quoted_minutes, 'note', w.note,
    'status', w.status, 'source', w.source, 'table', w.table_no, 'addedAt', w.added_at, 'calledAt', w.called_at, 'doneAt', w.done_at);
$$;

create or replace function private.event_json(e public.event_bookings) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'no', e.event_no, 'branchId', e.branch_id, 'branch', (select b.name from public.branches b where b.id = e.branch_id),
    'enquiryId', e.enquiry_id, 'packageId', e.package_id, 'package', (select p.title from public.event_packages p where p.id = e.package_id),
    'name', e.name, 'phone', e.phone, 'kind', e.kind, 'startsAt', e.starts_at, 'endsAt', e.ends_at, 'guests', e.guests, 'area', e.area,
    'quote', e.quote, 'deposit', e.deposit, 'stage', e.stage, 'notes', e.notes, 'createdAt', e.created_at, 'updatedAt', e.updated_at);
$$;

-- ---------- 3. host stand: tonight's bookings, the waiting list, waiting-list requests from the website
create or replace function public.dash_host(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch); v_day timestamptz := private.service_day_start();
begin
  return jsonb_build_object(
    'dayStart', v_day,
    'reservations', (select coalesce(jsonb_agg(private.reservation_json(r) order by r.starts_at), '[]') from public.reservations r
      where r.branch_id = p_branch and r.starts_at >= v_day and r.starts_at < v_day + interval '1 day'),
    'waitlist', (select coalesce(jsonb_agg(private.wait_json(w) order by w.added_at), '[]') from public.host_waitlist w
      where w.branch_id = p_branch and w.added_at >= v_day - interval '6 hours' and (w.status in ('waiting', 'called') or w.done_at >= v_day)),
    'web', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'phone', m.phone, 'message', m.message, 'at', m.created_at) order by m.created_at), '[]')
      from public.guest_messages m where m.restaurant_id = v_r and m.kind = 'waitlist' and not m.is_handled
        and (m.branch_id is null or m.branch_id = p_branch) and m.created_at > now() - interval '1 day')
  );
end $$;

-- ---------- 4. bookings for a range of days, with search (name, phone or booking number)
create or replace function public.dash_reservations(p_branch uuid, p_from timestamptz, p_to timestamptz, p_search text default '') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch); v_q text := lower(btrim(coalesce(p_search, ''))); v_digits text;
begin
  if p_to <= p_from or p_to - p_from > interval '62 days' then raise exception 'Pick a shorter range of days'; end if;
  v_digits := nullif(regexp_replace(v_q, '\D', '', 'g'), '');
  return (select coalesce(jsonb_agg(private.reservation_json(r) order by r.starts_at), '[]') from (
    select * from public.reservations r
    where r.restaurant_id = v_r and r.branch_id = p_branch and r.starts_at >= p_from and r.starts_at < p_to
      and (v_q = '' or position(v_q in lower(r.guest_name)) > 0 or r.booking_no::text = ltrim(v_q, '#')
           or (v_digits is not null and length(v_digits) >= 4 and position(v_digits in regexp_replace(r.guest_phone, '\D', '', 'g')) > 0))
    order by r.starts_at limit 400) r);
end $$;

-- ---------- 5. booking taken by staff (phone, WhatsApp, at the door)
create or replace function public.dash_book(p_branch uuid, p_table int, p_starts_at timestamptz, p_party int, p_name text, p_phone text,
  p_occasion text default null, p_notes text default null, p_channel public.booking_channel default 'phone', p_minutes int default 120)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]); t public.dining_tables; r public.reservations;
begin
  if p_starts_at is null or p_starts_at < now() - interval '15 minutes' or p_starts_at > now() + interval '90 days' then raise exception 'Pick a time between now and the next 90 days'; end if;
  if coalesce(p_minutes, 0) not between 30 and 360 then raise exception 'A booking lasts between 30 minutes and 6 hours'; end if;
  if length(btrim(coalesce(p_name, ''))) < 2 then raise exception 'Write the guest''s name'; end if;
  if coalesce(p_phone, '') !~ '^[0-9 +()-]{7,20}$' then raise exception 'Write a phone number we can call'; end if;
  select * into t from public.dining_tables where branch_id = p_branch and number = p_table and is_active;
  if t.id is null then raise exception 'Table % is not in this branch', p_table; end if;
  if coalesce(p_party, 0) < 1 or p_party > least(40, t.seats + 2) then raise exception 'Table % has % seats', p_table, t.seats; end if;
  insert into public.reservations (restaurant_id, branch_id, table_id, guest_name, guest_phone, party_size, starts_at, ends_at, occasion, notes, channel, status)
  values (v_r, p_branch, t.id, left(btrim(p_name), 80), btrim(p_phone), p_party, p_starts_at, p_starts_at + make_interval(mins => p_minutes),
          nullif(left(btrim(coalesce(p_occasion, '')), 40), ''), nullif(left(btrim(coalesce(p_notes, '')), 500), ''), coalesce(p_channel, 'phone'), 'confirmed')
  returning * into r;
  return private.reservation_json(r);
exception when exclusion_violation then
  raise exception 'Table % is already booked at that time', p_table using errcode = '23P01';
end $$;

-- ---------- 6. a booking's next step (confirm, seat, no show, cancel, finish) or a change (table, time, party)
-- Seating opens the visit on the table, the same as a guest scanning its QR code.
create or replace function public.dash_booking_set(p_id uuid, p_status public.reservation_status default null, p_table int default null,
  p_starts_at timestamptz default null, p_party int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.reservations; t public.dining_tables; ok boolean;
begin
  select * into r from public.reservations where id = p_id for update;
  if r.id is null or not private.has_role(r.restaurant_id, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]) then
    raise exception 'Booking not found' using errcode = '42501';
  end if;
  if p_table is not null or p_starts_at is not null or p_party is not null then
    if r.status not in ('pending', 'confirmed') then raise exception 'Only a booking that is still to come can be changed'; end if;
    select * into t from public.dining_tables where branch_id = r.branch_id and number = coalesce(p_table, r.table_no) and is_active;
    if t.id is null then raise exception 'Table % is not in this branch', coalesce(p_table, r.table_no); end if;
    if coalesce(p_party, r.party_size) not between 1 and least(40, t.seats + 2) then raise exception 'Table % has % seats', t.number, t.seats; end if;
    if p_starts_at is not null and (p_starts_at < now() - interval '15 minutes' or p_starts_at > now() + interval '90 days') then
      raise exception 'Pick a time between now and the next 90 days';
    end if;
    update public.reservations set table_id = t.id, party_size = coalesce(p_party, party_size),
      starts_at = coalesce(p_starts_at, starts_at), ends_at = coalesce(p_starts_at, starts_at) + (ends_at - starts_at)
    where id = r.id returning * into r;
  end if;
  if p_status is not null and p_status <> r.status then
    ok := case r.status
      when 'pending' then p_status in ('confirmed', 'cancelled')
      when 'confirmed' then p_status in ('seated', 'no_show', 'cancelled')
      when 'seated' then p_status = 'completed'
      when 'no_show' then p_status = 'confirmed'
      else false end;
    if not ok then raise exception 'This booking cannot go from % to %', r.status, p_status; end if;
    if p_status = 'seated' then
      if exists (select 1 from public.table_sessions s where s.table_id = r.table_id and s.status <> 'closed') then
        raise exception 'Table % is still in use. Free it, or move the booking to another table.', r.table_no;
      end if;
      insert into public.table_sessions (restaurant_id, branch_id, table_id) values (r.restaurant_id, r.branch_id, r.table_id);
    end if;
    update public.reservations set status = p_status where id = r.id returning * into r;
  end if;
  return private.reservation_json(r);
exception
  when exclusion_violation then raise exception 'That table is already booked at that time' using errcode = '23P01';
  when unique_violation then raise exception 'That table is still in use' using errcode = '23505';
end $$;

-- ---------- 7. walk-in waiting list
create or replace function public.dash_wait_add(p_branch uuid, p_name text, p_phone text, p_party int, p_quoted int default 15,
  p_note text default '', p_source text default 'walk_in')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]); w public.host_waitlist;
begin
  if coalesce(p_party, 0) not between 1 and 40 then raise exception 'Party size must be between 1 and 40'; end if;
  if coalesce(p_quoted, 15) not between 0 and 240 then raise exception 'Wait must be between 0 and 240 minutes'; end if;
  if nullif(btrim(coalesce(p_phone, '')), '') is not null and btrim(p_phone) !~ '^[0-9 +()-]{7,20}$' then raise exception 'Check the phone number'; end if;
  insert into public.host_waitlist (restaurant_id, branch_id, name, phone, party, quoted_minutes, note, source, added_by)
  values (v_r, p_branch, left(coalesce(nullif(btrim(coalesce(p_name, '')), ''), 'Walk-in'), 80), nullif(btrim(coalesce(p_phone, '')), ''), p_party,
          coalesce(p_quoted, 15), left(coalesce(p_note, ''), 200), case when p_source in ('walk_in', 'phone', 'website') then p_source else 'walk_in' end, (select auth.uid()))
  returning * into w;
  return private.wait_json(w);
end $$;

create or replace function public.dash_wait_set(p_id uuid, p_status text, p_table int default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare w public.host_waitlist; t public.dining_tables;
begin
  select * into w from public.host_waitlist where id = p_id for update;
  if w.id is null or not private.has_role(w.restaurant_id, array['owner', 'manager', 'cashier', 'waiter']::public.staff_role[]) then
    raise exception 'This guest is not on the list' using errcode = '42501';
  end if;
  if w.status in ('seated', 'left') then raise exception 'This guest is already off the list'; end if;
  if p_status = 'called' then
    update public.host_waitlist set status = 'called', called_at = now() where id = w.id returning * into w;
  elsif p_status = 'waiting' then
    update public.host_waitlist set status = 'waiting', called_at = null where id = w.id returning * into w;
  elsif p_status = 'left' then
    update public.host_waitlist set status = 'left', done_at = now() where id = w.id returning * into w;
  elsif p_status = 'seated' then
    select * into t from public.dining_tables where branch_id = w.branch_id and number = p_table and is_active;
    if t.id is null then raise exception 'Pick a table'; end if;
    if w.party > t.seats + 2 then raise exception 'Table % has % seats', t.number, t.seats; end if;
    if exists (select 1 from public.table_sessions s where s.table_id = t.id and s.status <> 'closed') then raise exception 'Table % is in use', t.number; end if;
    insert into public.table_sessions (restaurant_id, branch_id, table_id) values (w.restaurant_id, w.branch_id, t.id);
    update public.host_waitlist set status = 'seated', table_no = t.number, done_at = now() where id = w.id returning * into w;
  else
    raise exception 'Unknown step';
  end if;
  return private.wait_json(w);
exception when unique_violation then
  raise exception 'That table is in use' using errcode = '23505';
end $$;

-- ---------- 8. a website message (waiting list or event enquiry) is dealt with
create or replace function public.dash_message_done(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid;
begin
  select restaurant_id into v_r from public.guest_messages where id = p_id;
  if v_r is null or not private.has_role(v_r) then raise exception 'Message not found' using errcode = '42501'; end if;
  update public.guest_messages set is_handled = true where id = p_id;
end $$;

-- ---------- 9. events: enquiries from the website, events being planned, and packages
-- With p_from and p_to: every event in that range (for the calendar), lost ones left out.
create or replace function public.dash_events(p_branch uuid, p_from timestamptz default null, p_to timestamptz default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch);
begin
  if p_from is not null and (p_to is null or p_to <= p_from or p_to - p_from > interval '62 days') then raise exception 'Pick a shorter range of days'; end if;
  return jsonb_build_object(
    'enquiries', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'phone', m.phone, 'message', m.message, 'details', m.details,
        'branch', b.name, 'at', m.created_at) order by m.created_at desc), '[]')
      from public.guest_messages m left join public.branches b on b.id = m.branch_id
      where m.restaurant_id = v_r and m.kind = 'event' and not m.is_handled and (m.branch_id is null or m.branch_id = p_branch) and m.created_at > now() - interval '90 days'),
    'events', (select coalesce(jsonb_agg(private.event_json(e) order by e.starts_at nulls last, e.created_at), '[]') from public.event_bookings e
      where e.restaurant_id = v_r and (e.branch_id is null or e.branch_id = p_branch)
        and case when p_from is not null then e.starts_at >= p_from and e.starts_at < p_to and e.stage <> 'lost'
                 else e.stage in ('talking', 'quoted', 'booked') or e.updated_at > now() - interval '30 days' end),
    'packages', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'title', p.title) order by p.sort), '[]') from public.event_packages p where p.restaurant_id = v_r)
  );
end $$;

-- p: name, phone, kind, startsAt, hours, guests, area, packageId, quote, deposit, notes, stage. Without p_id a new event is made;
-- with p_enquiry the website enquiry it came from is marked as dealt with.
create or replace function public.dash_event_save(p_branch uuid, p_id uuid, p_enquiry uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.branch_restaurant(p_branch, array['owner', 'manager', 'cashier']::public.staff_role[]); e public.event_bookings;
  v_start timestamptz := nullif(p->>'startsAt', '')::timestamptz;
  v_hours numeric := coalesce(nullif(p->>'hours', '')::numeric, 3);
  v_guests int := nullif(p->>'guests', '')::int;
  v_stage text := coalesce(nullif(p->>'stage', ''), 'talking');
  v_pkg uuid := nullif(p->>'packageId', '')::uuid;
  v_enq uuid;
begin
  if v_stage not in ('talking', 'quoted', 'booked', 'done', 'lost') then raise exception 'Unknown stage'; end if;
  if v_hours not between 1 and 16 then raise exception 'An event lasts between 1 and 16 hours'; end if;
  if v_stage = 'booked' and (v_start is null or v_guests is null) then raise exception 'Add the date and the number of guests before you book it'; end if;
  if v_stage = 'quoted' and nullif(p->>'quote', '') is null then raise exception 'Write the price you quoted'; end if;
  if v_pkg is not null and not exists (select 1 from public.event_packages where id = v_pkg and restaurant_id = v_r) then v_pkg := null; end if;
  if p_id is null then
    select id into v_enq from public.guest_messages where id = p_enquiry and restaurant_id = v_r and kind = 'event';
    insert into public.event_bookings (restaurant_id, branch_id, enquiry_id, package_id, name, phone, kind, starts_at, ends_at, guests, area, quote, deposit, stage, notes, created_by)
    values (v_r, p_branch, v_enq, v_pkg, btrim(coalesce(p->>'name', '')), btrim(coalesce(p->>'phone', '')), coalesce(nullif(btrim(p->>'kind'), ''), 'Other'),
            v_start, v_start + v_hours::float8 * interval '1 hour', v_guests, left(coalesce(p->>'area', ''), 60),
            nullif(p->>'quote', '')::numeric, coalesce(nullif(p->>'deposit', '')::numeric, 0), v_stage, left(coalesce(p->>'notes', ''), 1000), (select auth.uid()))
    returning * into e;
    if v_enq is not null then update public.guest_messages set is_handled = true where id = v_enq; end if;
  else
    select * into e from public.event_bookings where id = p_id and restaurant_id = v_r for update;
    if e.id is null then raise exception 'Event not found'; end if;
    update public.event_bookings set package_id = v_pkg, name = btrim(coalesce(p->>'name', '')), phone = btrim(coalesce(p->>'phone', '')),
      kind = coalesce(nullif(btrim(p->>'kind'), ''), 'Other'), starts_at = v_start, ends_at = v_start + v_hours::float8 * interval '1 hour', guests = v_guests,
      area = left(coalesce(p->>'area', ''), 60), quote = nullif(p->>'quote', '')::numeric, deposit = coalesce(nullif(p->>'deposit', '')::numeric, 0),
      stage = v_stage, notes = left(coalesce(p->>'notes', ''), 1000), updated_at = now()
    where id = e.id returning * into e;
  end if;
  return private.event_json(e);
end $$;

-- ---------- grants
revoke all on function private.service_day_start(), private.reservation_json(public.reservations), private.wait_json(public.host_waitlist), private.event_json(public.event_bookings) from public, anon;
grant execute on function private.service_day_start(), private.reservation_json(public.reservations), private.wait_json(public.host_waitlist), private.event_json(public.event_bookings) to authenticated;
do $$ declare f text; begin
  foreach f in array array['dash_host(uuid)', 'dash_reservations(uuid,timestamptz,timestamptz,text)',
    'dash_book(uuid,int,timestamptz,int,text,text,text,text,public.booking_channel,int)',
    'dash_booking_set(uuid,public.reservation_status,int,timestamptz,int)', 'dash_wait_add(uuid,text,text,int,int,text,text)',
    'dash_wait_set(uuid,text,int)', 'dash_message_done(uuid)', 'dash_events(uuid,timestamptz,timestamptz)', 'dash_event_save(uuid,uuid,uuid,jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
