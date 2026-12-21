-- Website: floors, table layout, reservations and website content.
-- Builds on the ordering schema (restaurants, branches, dining_tables, menu, orders).
-- Visitors never read tables directly: they call the security definer functions at the end.

create extension if not exists btree_gist with schema extensions;

-- ---------- branches: details shown on the website
alter table public.branches
  add column if not exists slug text,
  add column if not exists hours text not null default '',
  add column if not exists image_url text,
  add column if not exists is_open boolean not null default true,
  add column if not exists sort integer not null default 0;
create unique index if not exists branches_restaurant_slug_key on public.branches (restaurant_id, slug);

-- ---------- floors (Ground, First, Second ...)
create table public.floors (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  level smallint not null check (level between 0 and 9),
  name text not null,
  description text not null default '',
  -- which 3D layout the website draws for this floor (see src/components/floor/buildFloor.ts)
  layout_key text not null default 'ground',
  unique (branch_id, level)
);

-- ---------- dining tables: floor and position on the 3D map
alter table public.dining_tables
  add column if not exists floor_id uuid references public.floors on delete set null,
  add column if not exists pos_x numeric(6,2),
  add column if not exists pos_z numeric(6,2),
  add column if not exists rotation numeric(5,3) not null default 0,
  add column if not exists is_booth boolean not null default false;
create index if not exists dining_tables_floor_idx on public.dining_tables (floor_id);

-- ---------- menu: flags the website uses
alter table public.menu_items
  add column if not exists is_spicy boolean not null default false,
  add column if not exists is_vegetarian boolean not null default false,
  add column if not exists is_signature boolean not null default false,
  add column if not exists tall_image_url text;

-- ---------- reservations
create type public.reservation_status as enum ('pending', 'confirmed', 'seated', 'completed', 'cancelled', 'no_show');
create type public.booking_channel as enum ('website', 'mobile_app', 'chat_bell', 'whatsapp', 'phone', 'walk_in');

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  booking_no bigint generated always as identity (start with 2001) unique,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  table_id uuid not null references public.dining_tables on delete restrict,
  guest_name text not null check (length(guest_name) between 2 and 80),
  guest_phone text not null check (guest_phone ~ '^[0-9 +()-]{7,20}$'),
  guest_email text,
  party_size integer not null check (party_size between 1 and 40),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  -- the table is held this many minutes after starts_at
  hold_minutes integer not null default 15 check (hold_minutes between 0 and 60),
  occasion text,
  notes text check (length(notes) <= 500),
  status public.reservation_status not null default 'confirmed',
  channel public.booking_channel not null default 'website',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- one active booking per table at a time
  exclude using gist (table_id with =, tstzrange(starts_at, ends_at) with &&)
    where (status in ('pending', 'confirmed', 'seated'))
);
create index reservations_branch_time_idx on public.reservations (branch_id, starts_at);

-- ---------- website content
create table public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  tab text not null, eyebrow text not null default '',
  title text not null, title_italic text not null default '', body text not null default '',
  primary_label text not null, primary_href text not null,
  secondary_label text, secondary_href text, secondary_live boolean not null default false,
  image_url text not null, image_mobile_url text not null,
  sort integer not null default 0, is_published boolean not null default true
);

create table public.event_packages (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  title text not null, body text not null default '', image_url text not null,
  sort integer not null default 0, is_published boolean not null default true
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  quote text not null, author text not null,
  is_featured boolean not null default false, is_published boolean not null default false,
  created_at timestamptz not null default now()
);

-- staff of the restaurant can see and edit the new tables (same rules as the ordering schema)
do $$
declare r text;
begin
  foreach r in array array['floors', 'reservations', 'hero_slides', 'event_packages', 'reviews'] loop
    execute format('alter table public.%I enable row level security', r);
    execute format('grant select, insert, update, delete on public.%I to authenticated', r);
    execute format('create policy "staff see their restaurant" on public.%I for select to authenticated using (private.has_role(restaurant_id))', r);
    execute format($f$create policy "managers edit" on public.%I for all to authenticated
      using (private.has_role(restaurant_id, array['owner','manager']::public.staff_role[]))
      with check (private.has_role(restaurant_id, array['owner','manager']::public.staff_role[]))$f$, r);
  end loop;
end $$;

-- ---------- live status of every table on one branch, for the website map.
-- Only numbers and status. Never names, phones or bills.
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
                     and rv.starts_at between now() - make_interval(mins => rv.hold_minutes) and now() + interval '2 hours' order by rv.starts_at limit 1) r on true
  where b.slug = p_branch and t.is_active
  order by t.number;
$$;

-- ---------- everything the home page needs, in one call
create or replace function public.get_home_content(p_restaurant text)
returns jsonb
language sql stable security definer set search_path = '' as $$
  with x as (select id from public.restaurants where slug = p_restaurant and is_active)
  select jsonb_build_object(
    'slides', coalesce((select jsonb_agg(to_jsonb(h) - 'restaurant_id' order by h.sort) from public.hero_slides h, x where h.restaurant_id = x.id and h.is_published), '[]'),
    'events', coalesce((select jsonb_agg(to_jsonb(e) - 'restaurant_id' order by e.sort) from public.event_packages e, x where e.restaurant_id = x.id and e.is_published), '[]'),
    'review', (select to_jsonb(v) - 'restaurant_id' from public.reviews v, x where v.restaurant_id = x.id and v.is_published and v.is_featured order by v.created_at desc limit 1),
    'branches', coalesce((select jsonb_agg(jsonb_build_object('slug', b.slug, 'name', b.name, 'address', b.address, 'phone', b.phone, 'hours', b.hours, 'image_url', b.image_url, 'is_open', b.is_open) order by b.sort) from public.branches b, x where b.restaurant_id = x.id), '[]'),
    'floors', coalesce((select jsonb_agg(jsonb_build_object('branch', b.slug, 'level', f.level, 'name', f.name, 'description', f.description,
                 'tables', (select count(*) from public.dining_tables t where t.floor_id = f.id and t.is_active),
                 'seats', (select coalesce(sum(t.seats), 0) from public.dining_tables t where t.floor_id = f.id and t.is_active)) order by f.level)
               from public.floors f join public.branches b on b.id = f.branch_id, x where f.restaurant_id = x.id), '[]'),
    'dishes', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'description', m.short_description, 'price', m.price, 'image_url', m.image_url,
                 'tall_image_url', m.tall_image_url, 'category', c.name, 'is_signature', m.is_signature, 'is_spicy', m.is_spicy, 'is_vegetarian', m.is_vegetarian, 'is_available', m.is_available) order by c.sort, m.sort)
               from public.menu_items m join public.menu_categories c on c.id = m.category_id, x where m.restaurant_id = x.id), '[]')
  );
$$;

-- ---------- book a table from the website or from Bell. Returns the booking number.
create or replace function public.create_reservation(
  p_restaurant text, p_branch text, p_table_no integer, p_starts_at timestamptz, p_party_size integer,
  p_name text, p_phone text, p_email text default null, p_occasion text default null, p_notes text default null,
  p_channel public.booking_channel default 'website')
returns bigint
language plpgsql security definer set search_path = '' as $$
declare v_table public.dining_tables; v_no bigint;
begin
  if p_starts_at < now() - interval '5 minutes' or p_starts_at > now() + interval '60 days' then
    raise exception 'Please pick a time between now and the next 60 days' using errcode = '22023';
  end if;
  select t.* into v_table from public.dining_tables t
    join public.branches b on b.id = t.branch_id join public.restaurants x on x.id = b.restaurant_id
    where x.slug = p_restaurant and b.slug = p_branch and t.number = p_table_no and t.is_active;
  if not found then raise exception 'Table not found' using errcode = 'P0002'; end if;
  if p_party_size > v_table.seats + 2 then
    raise exception 'Table % has % seats', p_table_no, v_table.seats using errcode = '22023';
  end if;
  insert into public.reservations (restaurant_id, branch_id, table_id, guest_name, guest_phone, guest_email, party_size, starts_at, ends_at, occasion, notes, channel)
  values (v_table.restaurant_id, v_table.branch_id, v_table.id, trim(p_name), trim(p_phone), nullif(trim(p_email), ''), p_party_size, p_starts_at, p_starts_at + interval '2 hours', p_occasion, p_notes, p_channel)
  returning booking_no into v_no;
  return v_no;
exception when exclusion_violation then
  raise exception 'This table was just booked by someone else' using errcode = '23P01';
end $$;

revoke all on function public.get_live_tables, public.get_home_content, public.create_reservation from public;
grant execute on function public.get_live_tables, public.get_home_content, public.create_reservation to anon, authenticated;
