-- Dashboard sign in: staff PIN on shared tills, choose a branch, create a restaurant.
-- Every function checks who is calling. Visitors (anon) get nothing here.

alter table public.staff
  add column if not exists phone text,
  add column if not exists station text;               -- "Till 2", "Tables 1 to 6"

-- PINs live in the private schema, which the API cannot read. Only bcrypt hashes, never the PIN.
create table if not exists private.staff_pins (
  user_id uuid not null,
  restaurant_id uuid not null,
  pin_hash text not null,
  tries smallint not null default 0,
  locked_until timestamptz,
  primary key (user_id, restaurant_id),
  foreign key (user_id, restaurant_id) references public.staff (user_id, restaurant_id) on delete cascade
);
revoke all on private.staff_pins from public, anon, authenticated;

alter table public.restaurants add column if not exists kind text not null default 'restaurant'
  check (kind in ('restaurant', 'cafe', 'fast_food', 'bakery'));
alter table public.restaurants add column if not exists created_by uuid references auth.users on delete set null;

-- 1. Where can I work? Restaurants and branches of the signed-in person, with their role.
create or replace function public.dash_my_places()
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'restaurantId', r.id, 'restaurant', r.name, 'slug', r.slug,
    'branchId', b.id, 'branch', b.name, 'branchSlug', b.slug, 'hours', b.hours, 'isOpen', b.is_open, 'image', b.image_url,
    'role', s.role, 'name', s.full_name
  ) order by r.name, b.sort, b.name), '[]'::jsonb)
  from public.staff s
  join public.restaurants r on r.id = s.restaurant_id and r.is_active
  join public.branches b on b.restaurant_id = r.id and (s.branch_id is null or s.branch_id = b.id)
  where s.user_id = auth.uid();
$$;

-- 2. Tickets on the rail: who works at this branch (for the PIN screen on a shared till).
create or replace function public.dash_branch_staff(p_branch uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_restaurant uuid;
begin
  select restaurant_id into v_restaurant from public.branches where id = p_branch;
  if v_restaurant is null or not private.has_role(v_restaurant) then
    raise exception 'You cannot see this team' using errcode = '42501';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'userId', s.user_id, 'name', s.full_name, 'role', s.role, 'station', s.station, 'hasPin', exists (select 1 from private.staff_pins p where p.user_id = s.user_id and p.restaurant_id = s.restaurant_id)
    ) order by case s.role when 'cashier' then 1 when 'waiter' then 2 when 'chef' then 3 when 'manager' then 4 when 'owner' then 5 else 6 end, s.full_name), '[]'::jsonb)
    from public.staff s
    where s.restaurant_id = v_restaurant and (s.branch_id is null or s.branch_id = p_branch) and s.role <> 'rider');
end $$;

-- 3. Check a PIN. Five wrong tries lock that person for 5 minutes.
create or replace function public.dash_check_pin(p_branch uuid, p_user uuid, p_pin text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_restaurant uuid; s public.staff; k private.staff_pins;
begin
  select restaurant_id into v_restaurant from public.branches where id = p_branch;
  if v_restaurant is null or not private.has_role(v_restaurant) then
    raise exception 'You cannot use this till' using errcode = '42501';
  end if;
  select * into s from public.staff where restaurant_id = v_restaurant and user_id = p_user;
  if s.user_id is null then return jsonb_build_object('ok', false, 'reason', 'unknown'); end if;
  select * into k from private.staff_pins where restaurant_id = v_restaurant and user_id = p_user for update;
  if k.user_id is null then return jsonb_build_object('ok', false, 'reason', 'no_pin'); end if;
  if k.locked_until is not null and k.locked_until > now() then
    return jsonb_build_object('ok', false, 'reason', 'locked', 'until', k.locked_until);
  end if;
  if p_pin !~ '^\d{4}$' or extensions.crypt(p_pin, k.pin_hash) <> k.pin_hash then
    update private.staff_pins set tries = tries + 1,
      locked_until = case when tries + 1 >= 5 then now() + interval '5 minutes' end
      where restaurant_id = v_restaurant and user_id = p_user;
    return jsonb_build_object('ok', false, 'reason', case when k.tries + 1 >= 5 then 'locked' else 'wrong' end, 'triesLeft', greatest(0, 4 - k.tries));
  end if;
  update private.staff_pins set tries = 0, locked_until = null where restaurant_id = v_restaurant and user_id = p_user;
  return jsonb_build_object('ok', true, 'userId', s.user_id, 'name', s.full_name, 'role', s.role, 'station', s.station);
end $$;

-- 4. Set my own PIN (4 digits), for every restaurant I work at.
create or replace function public.dash_set_my_pin(p_pin text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_pin !~ '^\d{4}$' then raise exception 'The PIN must be 4 digits'; end if;
  if p_pin in ('0000', '1111', '1234', '4321', '2222', '9999') then raise exception 'Pick a PIN that is harder to guess'; end if;
  if not exists (select 1 from public.staff where user_id = auth.uid()) then raise exception 'You are not part of a restaurant team yet'; end if;
  insert into private.staff_pins (user_id, restaurant_id, pin_hash)
    select user_id, restaurant_id, extensions.crypt(p_pin, extensions.gen_salt('bf')) from public.staff where user_id = auth.uid()
    on conflict (user_id, restaurant_id) do update set pin_hash = excluded.pin_hash, tries = 0, locked_until = null;
end $$;

-- 5. A new owner creates a restaurant: one branch, a ground floor and the tables.
create or replace function public.dash_create_restaurant(p_name text, p_area text, p_tables int, p_kind text, p_full_name text, p_phone text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_slug text; v_r uuid; v_b uuid; v_f uuid; v_city text; v_branch text;
begin
  if v_uid is null then raise exception 'Please sign in first' using errcode = '42501'; end if;
  p_name := btrim(coalesce(p_name, '')); p_area := btrim(coalesce(p_area, ''));
  if length(p_name) < 2 or length(p_name) > 60 then raise exception 'Write the restaurant name (2 to 60 letters)'; end if;
  if length(p_area) < 2 or length(p_area) > 80 then raise exception 'Write the city and area'; end if;
  if p_tables is null or p_tables < 1 or p_tables > 200 then raise exception 'Tables must be between 1 and 200'; end if;
  if p_kind not in ('restaurant', 'cafe', 'fast_food', 'bakery') then p_kind := 'restaurant'; end if;
  if (select count(*) from public.restaurants where created_by = v_uid) >= 3 then
    raise exception 'You already made 3 restaurants. Ask us to add more.';
  end if;

  v_slug := trim(both '-' from regexp_replace(lower(p_name), '[^a-z0-9]+', '-', 'g'));
  if v_slug = '' then v_slug := 'restaurant'; end if;
  if exists (select 1 from public.restaurants where slug = v_slug) then
    v_slug := v_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 5);
  end if;
  -- "Lahore, Gulberg" -> branch "Gulberg"
  v_city := btrim(split_part(p_area, ',', 1));
  v_branch := coalesce(nullif(btrim(substr(p_area, length(split_part(p_area, ',', 1)) + 2)), ''), v_city);

  insert into public.restaurants (name, slug, kind, created_by) values (p_name, v_slug, p_kind, v_uid) returning id into v_r;
  insert into public.branches (restaurant_id, name, slug, address, is_open, sort)
    values (v_r, v_branch, trim(both '-' from regexp_replace(lower(v_branch), '[^a-z0-9]+', '-', 'g')), p_area, true, 1) returning id into v_b;
  insert into public.floors (restaurant_id, branch_id, level, name, description) values (v_r, v_b, 0, 'Ground floor', 'Main hall') returning id into v_f;
  insert into public.dining_tables (restaurant_id, branch_id, number, area, seats, floor_id)
    select v_r, v_b, n, 'Ground floor', 4, v_f from generate_series(1, p_tables) n;
  insert into public.staff (user_id, restaurant_id, branch_id, role, full_name, phone)
    values (v_uid, v_r, null, 'owner', coalesce(nullif(btrim(p_full_name), ''), 'Owner'), nullif(btrim(coalesce(p_phone, '')), ''));
  return jsonb_build_object('restaurantId', v_r, 'slug', v_slug, 'branchId', v_b, 'branch', v_branch, 'tables', p_tables);
end $$;

revoke all on function public.dash_my_places() from public, anon;
revoke all on function public.dash_branch_staff(uuid) from public, anon;
revoke all on function public.dash_check_pin(uuid, uuid, text) from public, anon;
revoke all on function public.dash_set_my_pin(text) from public, anon;
revoke all on function public.dash_create_restaurant(text, text, int, text, text, text) from public, anon;
grant execute on function public.dash_my_places() to authenticated;
grant execute on function public.dash_branch_staff(uuid) to authenticated;
grant execute on function public.dash_check_pin(uuid, uuid, text) to authenticated;
grant execute on function public.dash_set_my_pin(text) to authenticated;
grant execute on function public.dash_create_restaurant(text, text, int, text, text, text) to authenticated;
