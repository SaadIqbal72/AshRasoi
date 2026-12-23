-- Customers (worked out from orders and bookings: there is no separate list to keep), Branches and Settings.
-- Owners and managers see them; only owners change branches and restaurant settings.

-- One guest across orders and bookings: the last 10 digits of their phone, or their account when there is no phone.
create or replace function private.cust_key(p_customer uuid, p_phone text) returns text language sql immutable set search_path = '' as $$
  select case
    when length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 7 then 'p' || right(regexp_replace(p_phone, '\D', '', 'g'), 10)
    when p_customer is not null then 'u' || p_customer::text
  end;
$$;

create or replace function private.cust_events(p_restaurant uuid)
returns table (k text, name text, phone text, email text, uid uuid, at timestamptz, amt numeric, kind text, service text, branch_id uuid, ref uuid)
language sql stable security definer set search_path = '' as $$
  select private.cust_key(o.customer_id, o.customer_phone), nullif(btrim(o.customer_name), ''), o.customer_phone, o.customer_email, o.customer_id,
         o.placed_at, o.total, 'order', o.service::text, o.branch_id, o.id
  from public.orders o where o.restaurant_id = p_restaurant and o.status <> 'cancelled'
  union all
  select private.cust_key(r.customer_id, r.guest_phone), nullif(btrim(r.guest_name), ''), r.guest_phone, r.guest_email, r.customer_id,
         r.starts_at, 0, 'booking', null, r.branch_id, r.id
  from public.reservations r where r.restaurant_id = p_restaurant and r.status <> 'cancelled';
$$;

create or replace function public.dash_customers(p_branch uuid, p_search text default null, p_filter text default 'all', p_sort text default 'recent',
  p_limit integer default 20, p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); v_q text := nullif(btrim(coalesce(p_search, '')), '');
  v_lim int := least(greatest(coalesce(p_limit, 20), 1), 100); v_off int := greatest(coalesce(p_offset, 0), 0);
begin
  return (
    with ev as (select * from private.cust_events(v_r) where k is not null),
    p as (
      select k,
        (array_agg(name order by at desc) filter (where name is not null))[1] name,
        (array_agg(phone order by at desc) filter (where phone is not null))[1] phone,
        (array_agg(email order by at desc) filter (where email is not null))[1] email,
        bool_or(uid is not null) registered,
        count(*) filter (where kind = 'order') orders,
        count(*) filter (where kind = 'booking') bookings,
        coalesce(sum(amt), 0) spent,
        min(at) first_at,
        coalesce(max(at) filter (where at <= now()), min(at)) last_at,
        coalesce(array_agg(distinct service) filter (where service is not null), '{}') services,
        (array_agg(branch_id order by at desc))[1] branch_id
      from ev group by k),
    f as (
      select * from p
      where (v_q is null or name ilike '%' || v_q || '%' or phone ilike '%' || v_q || '%' or email ilike '%' || v_q || '%'
             or regexp_replace(coalesce(phone, ''), '\D', '', 'g') like '%' || regexp_replace(v_q, '\D', '', 'g') || '%' and length(regexp_replace(v_q, '\D', '', 'g')) >= 3)
        and (coalesce(p_filter, 'all') = 'all'
             or (p_filter = 'new' and first_at >= now() - interval '30 days')
             or (p_filter = 'regular' and orders + bookings >= 3)
             or (p_filter = 'lapsed' and last_at < now() - interval '45 days')
             or (p_filter = 'registered' and registered)))
    select jsonb_build_object(
      'total', (select count(*) from p),
      'new', (select count(*) from p where first_at >= now() - interval '30 days'),
      'returning', (select count(*) from p where orders >= 2),
      'buyers', (select count(*) from p where orders >= 1),
      'avgSpend', (select coalesce(round(avg(spent)), 0) from p where orders >= 1),
      'matched', (select count(*) from f),
      'list', (select coalesce(jsonb_agg(jsonb_build_object('key', k, 'name', coalesce(name, 'Guest'), 'phone', phone, 'email', email, 'registered', registered,
            'orders', orders, 'bookings', bookings, 'spent', spent, 'first', first_at, 'last', last_at, 'services', to_jsonb(services),
            'branch', (select b.name from public.branches b where b.id = x.branch_id)) order by x.n), '[]'::jsonb)
          from (select f.*, row_number() over (order by
              case when p_sort = 'spent' then spent end desc nulls last,
              case when p_sort = 'visits' then orders + bookings end desc nulls last,
              last_at desc nulls last, k) n
            from f order by n limit v_lim offset v_off) x)
    )
  );
end $$;

create or replace function public.dash_customer(p_branch uuid, p_key text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
begin
  return (
    with ev as (select * from private.cust_events(v_r) where k = p_key),
    oi as (select i.* from public.order_items i join ev on ev.kind = 'order' and ev.ref = i.order_id)
    select case when not exists (select 1 from ev) then null else jsonb_build_object(
      'key', p_key,
      'name', coalesce((select name from ev where name is not null order by at desc limit 1), 'Guest'),
      'phone', (select phone from ev where phone is not null order by at desc limit 1),
      'email', (select email from ev where email is not null order by at desc limit 1),
      'registered', exists (select 1 from ev where uid is not null),
      'orders', (select count(*) from ev where kind = 'order'),
      'spent', (select coalesce(sum(amt), 0) from ev),
      'first', (select min(at) from ev),
      'last', (select coalesce(max(at) filter (where at <= now()), min(at)) from ev),
      'rating', (select round(avg(mr.stars), 1) from public.meal_ratings mr join oi on oi.id = mr.order_item_id),
      'ratings', (select count(*) from public.meal_ratings mr join oi on oi.id = mr.order_item_id),
      'favourites', (select coalesce(jsonb_agg(x order by x.qty desc), '[]'::jsonb) from (
          select oi.name, sum(oi.quantity) qty, max(m.image_url) image
          from oi left join public.menu_items m on m.id = oi.menu_item_id group by oi.name order by sum(oi.quantity) desc limit 5) x),
      'history', (select coalesce(jsonb_agg(x order by x.at desc), '[]'::jsonb) from (
          select ev.kind, ev.ref id, ev.at, ev.amt total, ev.service, b.name branch,
            case when ev.kind = 'order' then (select o.order_no from public.orders o where o.id = ev.ref)
                 else (select r.booking_no from public.reservations r where r.id = ev.ref) end no,
            case when ev.kind = 'order' then (select o.status::text from public.orders o where o.id = ev.ref)
                 else (select r.status::text from public.reservations r where r.id = ev.ref) end status,
            case when ev.kind = 'order' then (select string_agg(i.quantity || '× ' || i.name, ', ' order by i.name) from public.order_items i where i.order_id = ev.ref)
                 else (select r.party_size || ' guests' || coalesce(', table ' || r.table_no, '') from public.reservations r where r.id = ev.ref) end detail
          from ev left join public.branches b on b.id = ev.branch_id order by ev.at desc limit 30) x),
      'addresses', (select coalesce(jsonb_agg(jsonb_build_object('label', a.label, 'line', a.line)), '[]'::jsonb)
          from public.customer_addresses a where a.user_id = (select uid from ev where uid is not null limit 1))
    ) end
  );
end $$;

-- ---------- branches
create or replace function public.dash_branches(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); v_a timestamptz := private.pk_at(private.pk_date()); v_m timestamptz := private.pk_at(private.pk_date() - 29);
begin
  return jsonb_build_object(
    'canEdit', private.has_role(v_r, array['owner']::public.staff_role[]),
    'current', p_branch,
    'branches', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', b.id, 'name', b.name, 'slug', b.slug, 'address', b.address, 'phone', b.phone, 'hours', b.hours, 'open', b.is_open,
        'image', b.image_url, 'lat', b.lat, 'lng', b.lng,
        'today', (select coalesce(sum(total), 0) from public.orders where branch_id = b.id and status <> 'cancelled' and placed_at >= v_a),
        'ordersToday', (select count(*) from public.orders where branch_id = b.id and status <> 'cancelled' and placed_at >= v_a),
        'month', (select coalesce(sum(total), 0) from public.orders where branch_id = b.id and status <> 'cancelled' and placed_at >= v_m),
        'ordersMonth', (select count(*) from public.orders where branch_id = b.id and status <> 'cancelled' and placed_at >= v_m),
        'tables', (select count(*) from public.dining_tables where branch_id = b.id and is_active),
        'floors', (select count(*) from public.floors where branch_id = b.id),
        'staff', (select count(*) from public.staff where branch_id = b.id),
        'onShift', (select count(*) from public.staff_attendance where branch_id = b.id and clock_out is null and clock_in > now() - interval '20 hours'),
        'busy', (select count(distinct table_id) from public.table_sessions where branch_id = b.id and status <> 'closed')
      ) order by b.sort, b.name), '[]'::jsonb) from public.branches b where b.restaurant_id = v_r));
end $$;

-- Add or change a branch. p: name, address, phone, hours, open, image, lat, lng. Owners only.
create or replace function public.dash_branch_save(p_branch uuid, p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); b public.branches; v_name text := btrim(coalesce(p ->> 'name', '')); v_slug text;
  v_lat double precision; v_lng double precision; v_img text := nullif(btrim(coalesce(p ->> 'image', '')), '');
begin
  if not private.has_role(v_r, array['owner']::public.staff_role[]) then raise exception 'Only the owner can change branches' using errcode = '42501'; end if;
  if length(v_name) < 2 or length(v_name) > 60 then raise exception 'Give the branch a name'; end if;
  if length(btrim(coalesce(p ->> 'address', ''))) < 4 then raise exception 'Type the address'; end if;
  if length(coalesce(p ->> 'address', '')) > 160 or length(coalesce(p ->> 'hours', '')) > 80 or length(coalesce(p ->> 'phone', '')) > 30 then raise exception 'Some of it is too long'; end if;
  begin v_lat := nullif(p ->> 'lat', '')::double precision; v_lng := nullif(p ->> 'lng', '')::double precision; exception when others then raise exception 'Check the map position'; end;
  if (v_lat is null) <> (v_lng is null) or v_lat not between -90 and 90 or v_lng not between -180 and 180 then raise exception 'Check the map position'; end if;
  if v_img is not null and v_img !~ '^(/|https://)' then raise exception 'That photo cannot be used'; end if;
  if exists (select 1 from public.branches where restaurant_id = v_r and lower(name) = lower(v_name) and id is distinct from p_id) then raise exception 'There is already a branch called %', v_name; end if;
  if p_id is null then
    v_slug := coalesce(private.slugify(v_name), 'branch');
    if exists (select 1 from public.branches where restaurant_id = v_r and slug = v_slug) then v_slug := v_slug || '-' || substr(md5(random()::text), 1, 4); end if;
    insert into public.branches (restaurant_id, name, slug, address, phone, hours, is_open, image_url, lat, lng, sort)
    values (v_r, v_name, v_slug, btrim(p ->> 'address'), nullif(btrim(coalesce(p ->> 'phone', '')), ''), btrim(coalesce(p ->> 'hours', '')),
      coalesce((p ->> 'open')::boolean, true), v_img, v_lat, v_lng, coalesce((select max(sort) + 1 from public.branches where restaurant_id = v_r), 1))
    returning * into b;
  else
    update public.branches set name = v_name, address = btrim(p ->> 'address'), phone = nullif(btrim(coalesce(p ->> 'phone', '')), ''),
      hours = btrim(coalesce(p ->> 'hours', '')), is_open = coalesce((p ->> 'open')::boolean, is_open),
      image_url = coalesce(v_img, image_url), lat = v_lat, lng = v_lng
    where id = p_id and restaurant_id = v_r returning * into b;
    if b.id is null then raise exception 'That branch was not found'; end if;
  end if;
  return jsonb_build_object('id', b.id, 'name', b.name);
end $$;

-- ---------- settings
create or replace function public.dash_settings(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); r public.restaurants;
begin
  select * into r from public.restaurants where id = v_r;
  return jsonb_build_object(
    'canEdit', private.has_role(v_r, array['owner']::public.staff_role[]),
    'restaurant', jsonb_build_object('name', r.name, 'slug', r.slug, 'kind', r.kind, 'currency', r.currency, 'taxRate', round(r.tax_rate * 100, 2),
       'deliveryFee', r.delivery_fee, 'testMode', r.payments_test_mode, 'since', r.created_at),
    'codes', (select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'code', d.code, 'percent', d.percent, 'active', d.is_active, 'until', d.valid_until,
        'uses', (select count(*) from public.orders o where o.restaurant_id = v_r and o.discount_code = d.code and o.status <> 'cancelled'),
        'given', (select coalesce(sum(o.discount), 0) from public.orders o where o.restaurant_id = v_r and o.discount_code = d.code and o.status <> 'cancelled')
      ) order by d.is_active desc, d.code), '[]'::jsonb) from public.discount_codes d where d.restaurant_id = v_r),
    'counts', jsonb_build_object('branches', (select count(*) from public.branches where restaurant_id = v_r), 'staff', (select count(*) from public.staff where restaurant_id = v_r),
       'dishes', (select count(*) from public.menu_items where restaurant_id = v_r)));
end $$;

-- p: name, kind, taxRate (percent), deliveryFee, testMode. Owners only.
create or replace function public.dash_settings_save(p_branch uuid, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); v_name text := btrim(coalesce(p ->> 'name', '')); v_tax numeric; v_fee numeric;
begin
  if not private.has_role(v_r, array['owner']::public.staff_role[]) then raise exception 'Only the owner can change these settings' using errcode = '42501'; end if;
  if length(v_name) < 2 or length(v_name) > 60 then raise exception 'Type the restaurant name'; end if;
  if coalesce(p ->> 'kind', '') not in ('restaurant', 'cafe', 'fast_food', 'bakery') then raise exception 'Pick what kind of place it is'; end if;
  begin v_tax := (p ->> 'taxRate')::numeric; v_fee := (p ->> 'deliveryFee')::numeric; exception when others then raise exception 'Check the numbers'; end;
  if v_tax is null or v_tax < 0 or v_tax > 50 then raise exception 'Tax is a percent between 0 and 50'; end if;
  if v_fee is null or v_fee < 0 or v_fee > 10000 then raise exception 'Check the delivery fee'; end if;
  update public.restaurants set name = v_name, kind = p ->> 'kind', tax_rate = round(v_tax / 100, 4), delivery_fee = round(v_fee, 2),
    payments_test_mode = coalesce((p ->> 'testMode')::boolean, payments_test_mode)
  where id = v_r;
end $$;

create or replace function public.dash_discount_save(p_branch uuid, p_id uuid, p_code text, p_percent numeric, p_until timestamptz, p_active boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); v_code text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g')); d public.discount_codes;
begin
  if v_code !~ '^[A-Z0-9_-]{3,20}$' then raise exception 'Codes are 3 to 20 letters and numbers'; end if;
  if p_percent is null or p_percent <= 0 or p_percent > 100 then raise exception 'The discount is a percent from 1 to 100'; end if;
  if exists (select 1 from public.discount_codes where restaurant_id = v_r and code = v_code and id is distinct from p_id) then raise exception 'There is already a code %', v_code; end if;
  if p_id is null then
    insert into public.discount_codes (restaurant_id, code, percent, is_active, valid_until) values (v_r, v_code, round(p_percent, 2), coalesce(p_active, true), p_until) returning * into d;
  else
    update public.discount_codes set code = v_code, percent = round(p_percent, 2), is_active = coalesce(p_active, is_active), valid_until = p_until
    where id = p_id and restaurant_id = v_r returning * into d;
    if d.id is null then raise exception 'That code was not found'; end if;
  end if;
  return jsonb_build_object('id', d.id, 'code', d.code);
end $$;

create or replace function public.dash_discount_delete(p_branch uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
begin
  delete from public.discount_codes where id = p_id and restaurant_id = v_r;
end $$;

revoke all on function public.dash_customers, public.dash_customer, public.dash_branches, public.dash_branch_save, public.dash_settings,
  public.dash_settings_save, public.dash_discount_save, public.dash_discount_delete from public, anon;
grant execute on function public.dash_customers, public.dash_customer, public.dash_branches, public.dash_branch_save, public.dash_settings,
  public.dash_settings_save, public.dash_discount_save, public.dash_discount_delete to authenticated;
revoke all on function private.cust_key, private.cust_events from public, anon;
