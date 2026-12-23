-- Menu and stock for the RestoraOS dashboard: Menu (dishes, categories, choices, photos), Recipes,
-- Inventory (stock, counts, waste) and Purchasing (suppliers, purchase orders, receiving).
--
--  * The menu belongs to the restaurant (every branch sells the same dishes). Owners and managers change it.
--  * Stock items are a list kept for the restaurant. How much is on the shelf is kept per branch.
--  * On the shelf = the last count + what came in since − what was thrown away since − what the dishes sold since used
--    (orders accepted and not cancelled, times the recipe). No triggers on orders: it is worked out when asked.
--  * A recipe sets the dish cost (menu_item_costs), so Products and Profit and loss use it.
--  * Receiving a purchase order adds the stock, updates what each item costs, and can add a Food expense.
--  * Chefs can see stock and recipes, count and log waste. Costs and money are for owners and managers.
--  * Tables are reached through these functions only (row-level security on, no policies).

-- ---------- tables
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 80),
  contact text check (contact is null or length(contact) <= 80),
  phone text check (phone is null or length(phone) <= 30),
  note text check (note is null or length(note) <= 300),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists suppliers_restaurant_idx on public.suppliers (restaurant_id);
alter table public.suppliers enable row level security;

create table if not exists public.stock_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 60),
  unit text not null check (unit in ('kg', 'L', 'pcs', 'dozen', 'pack')),
  category text not null default 'other' check (category in ('meat', 'produce', 'dairy', 'dry', 'spices', 'drinks', 'packaging', 'other')),
  cost numeric(10,2) not null default 0 check (cost >= 0 and cost <= 1000000),
  par numeric(10,3) not null default 0 check (par >= 0 and par <= 100000),
  supplier_id uuid references public.suppliers on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists stock_items_name_key on public.stock_items (restaurant_id, lower(name)) where is_active;
alter table public.stock_items enable row level security;

create table if not exists public.recipe_lines (
  menu_item_id uuid not null references public.menu_items on delete cascade,
  stock_item_id uuid not null references public.stock_items on delete cascade,
  qty numeric(10,4) not null check (qty > 0 and qty <= 1000),
  primary key (menu_item_id, stock_item_id)
);
create index if not exists recipe_lines_stock_idx on public.recipe_lines (stock_item_id);
alter table public.recipe_lines enable row level security;

create sequence if not exists public.purchase_order_no start 101;
create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_no bigint not null default nextval('public.purchase_order_no'),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  supplier_id uuid not null references public.suppliers on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'ordered', 'received', 'cancelled')),
  expected_on date,
  note text check (note is null or length(note) <= 300),
  total numeric(12,2) not null default 0,
  expense_id uuid references public.expenses on delete set null,
  created_by uuid,
  created_at timestamptz not null default now(),
  ordered_at timestamptz,
  received_at timestamptz,
  received_by uuid
);
create index if not exists purchase_orders_branch_idx on public.purchase_orders (branch_id, created_at desc);
alter table public.purchase_orders enable row level security;

create table if not exists public.purchase_lines (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references public.purchase_orders on delete cascade,
  stock_item_id uuid not null references public.stock_items on delete restrict,
  qty numeric(10,3) not null check (qty > 0 and qty <= 100000),
  cost numeric(10,2) not null check (cost >= 0 and cost <= 1000000),
  received_qty numeric(10,3) check (received_qty is null or (received_qty >= 0 and received_qty <= 100000))
);
create index if not exists purchase_lines_po_idx on public.purchase_lines (po_id);
alter table public.purchase_lines enable row level security;

-- count: qty is what was on the shelf (expected is what the numbers said). received, waste, adjust: qty is the change.
create table if not exists public.stock_moves (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  stock_item_id uuid not null references public.stock_items on delete cascade,
  kind text not null check (kind in ('count', 'received', 'waste', 'adjust')),
  qty numeric(12,3) not null,
  expected numeric(12,3),
  reason text check (reason is null or reason in ('spoiled', 'cooked', 'left', 'other')),
  cost numeric(10,2) not null default 0,
  note text check (note is null or length(note) <= 200),
  po_id uuid references public.purchase_orders on delete set null,
  created_by uuid,
  at timestamptz not null default now()
);
create index if not exists stock_moves_branch_item_idx on public.stock_moves (branch_id, stock_item_id, at desc);
alter table public.stock_moves enable row level security;

-- ---------- photos of dishes: a public bucket, files under "<restaurant id>/"
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create or replace function private.menu_boss(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  begin v := split_part(p_name, '/', 1)::uuid; exception when others then return false; end;
  return private.has_role(v, array['owner', 'manager']::public.staff_role[]);
end $$;
grant execute on function private.menu_boss to authenticated;

drop policy if exists "bosses add dish photos" on storage.objects;
drop policy if exists "bosses remove dish photos" on storage.objects;
create policy "bosses add dish photos" on storage.objects for insert to authenticated with check (bucket_id = 'menu-images' and private.menu_boss(name));
create policy "bosses remove dish photos" on storage.objects for delete to authenticated using (bucket_id = 'menu-images' and private.menu_boss(name));

-- ---------- helpers
create or replace function private.is_boss(p_restaurant uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select private.has_role(p_restaurant, array['owner', 'manager']::public.staff_role[]);
$$;

create or replace function private.kitchen_staff(p_branch uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select private.branch_restaurant(p_branch, array['owner', 'manager', 'chef']::public.staff_role[]);
$$;

create or replace function private.slugify(p text) returns text language sql immutable set search_path = '' as $$
  select nullif(btrim(regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]+', '-', 'g'), '-'), '');
$$;

-- How much of a stock item the dishes sold at a branch used, in the item's unit.
create or replace function private.recipe_use(p_branch uuid, p_item uuid, p_from timestamptz, p_to timestamptz default 'infinity')
returns numeric language sql stable security definer set search_path = '' as $$
  select coalesce(sum(oi.quantity * rl.qty), 0)
  from public.recipe_lines rl
  join public.order_items oi on oi.menu_item_id = rl.menu_item_id
  join public.orders o on o.id = oi.order_id
  where rl.stock_item_id = p_item and o.branch_id = p_branch and o.status not in ('new', 'cancelled')
    and o.placed_at > p_from and o.placed_at <= p_to;
$$;

-- On the shelf now, per stock item, for one branch.
create or replace function private.stock_levels(p_branch uuid)
returns table (item_id uuid, on_hand numeric, counted_at timestamptz, used_since numeric)
language sql stable security definer set search_path = '' as $$
  select i.id,
    coalesce(c.qty, 0) + coalesce(d.delta, 0) - u.used,
    c.at,
    u.used
  from public.stock_items i
  join public.branches b on b.id = p_branch and b.restaurant_id = i.restaurant_id
  left join lateral (select m.qty, m.at from public.stock_moves m where m.branch_id = p_branch and m.stock_item_id = i.id and m.kind = 'count' order by m.at desc limit 1) c on true
  left join lateral (select sum(m.qty) delta from public.stock_moves m where m.branch_id = p_branch and m.stock_item_id = i.id
                     and m.kind in ('received', 'waste', 'adjust') and m.at > coalesce(c.at, '-infinity'::timestamptz)) d on true
  cross join lateral (select private.recipe_use(p_branch, i.id, coalesce(c.at, '-infinity'::timestamptz)) used) u
  where i.is_active;
$$;

-- Dish costs from recipes. Only dishes with a recipe; p_stock limits it to dishes that use that item.
create or replace function private.recost(p_restaurant uuid, p_stock uuid default null, p_dish uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.menu_item_costs (menu_item_id, restaurant_id, cost, updated_by)
  select rl.menu_item_id, p_restaurant, least(round(sum(rl.qty * i.cost), 2), 1000000), auth.uid()
  from public.recipe_lines rl join public.stock_items i on i.id = rl.stock_item_id
  join public.menu_items m on m.id = rl.menu_item_id and m.restaurant_id = p_restaurant
  where (p_dish is null or rl.menu_item_id = p_dish)
    and (p_stock is null or rl.menu_item_id in (select menu_item_id from public.recipe_lines where stock_item_id = p_stock))
  group by rl.menu_item_id
  on conflict (menu_item_id) do update set cost = excluded.cost, updated_by = excluded.updated_by, updated_at = now();
end $$;

-- ======================================================================= MENU
create or replace function public.dash_menu_admin(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.kitchen_staff(p_branch); v_boss boolean := private.is_boss(v_r);
  v_a timestamptz := now() - interval '30 days';
begin
  return jsonb_build_object(
    'canEdit', v_boss,
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'image', c.image_url,
        'count', (select count(*) from public.menu_items m where m.category_id = c.id)) order by c.sort, c.name), '[]'::jsonb)
      from public.menu_categories c where c.restaurant_id = v_r),
    'items', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id, 'categoryId', m.category_id, 'name', m.name, 'short', m.short_description, 'description', m.description,
        'price', m.price, 'image', coalesce(m.image_url, m.tall_image_url), 'minutes', m.prep_minutes, 'available', m.is_available,
        'popular', m.is_popular, 'spicy', m.is_spicy, 'vegetarian', m.is_vegetarian, 'signature', m.is_signature,
        'rating', m.rating_avg, 'ratings', m.rating_count,
        'cost', case when v_boss then (select k.cost from public.menu_item_costs k where k.menu_item_id = m.id) end,
        'recipe', (select count(*) from public.recipe_lines rl where rl.menu_item_id = m.id),
        'sold', (select coalesce(sum(oi.quantity), 0) from public.order_items oi join public.orders o on o.id = oi.order_id
                 where oi.menu_item_id = m.id and o.branch_id = p_branch and o.status <> 'cancelled' and o.placed_at >= v_a),
        'groups', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'required', g.is_required,
            'options', (select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'price', o.price_change) order by o.sort), '[]'::jsonb)
                        from public.item_options o where o.group_id = g.id)) order by g.sort), '[]'::jsonb)
          from public.item_option_groups g where g.menu_item_id = m.id)
      ) order by m.sort, m.name), '[]'::jsonb) from public.menu_items m where m.restaurant_id = v_r));
end $$;

-- Add or change a dish. p: name, categoryId, short, description, price, minutes, available, popular, spicy, vegetarian,
-- signature, image (a picture address, or null to keep), groups [{name, required, options [{name, price}]}].
create or replace function public.dash_menu_item_save(p_branch uuid, p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); m public.menu_items;
  v_name text := btrim(coalesce(p ->> 'name', '')); v_price numeric; v_cat uuid; v_slug text; g jsonb; o jsonb; v_g uuid; gi int := 0; oi int;
  v_img text := nullif(btrim(coalesce(p ->> 'image', '')), '');
begin
  if length(v_name) < 2 or length(v_name) > 60 then raise exception 'Give the dish a name'; end if;
  begin v_price := (p ->> 'price')::numeric; exception when others then v_price := null; end;
  if v_price is null or v_price <= 0 or v_price > 1000000 then raise exception 'Type the price in rupees'; end if;
  begin v_cat := (p ->> 'categoryId')::uuid; exception when others then v_cat := null; end;
  if not exists (select 1 from public.menu_categories where id = v_cat and restaurant_id = v_r) then raise exception 'Pick a category'; end if;
  if v_img is not null and v_img !~ '^(/|https://)' then raise exception 'That photo cannot be used'; end if;
  if length(coalesce(p ->> 'short', '')) > 120 or length(coalesce(p ->> 'description', '')) > 600 then raise exception 'The description is too long'; end if;

  if p_id is null then
    v_slug := coalesce(private.slugify(v_name), 'dish');
    if exists (select 1 from public.menu_items where restaurant_id = v_r and slug = v_slug) then v_slug := v_slug || '-' || substr(md5(random()::text), 1, 4); end if;
    insert into public.menu_items (restaurant_id, category_id, name, price, slug, sort, is_available)
    values (v_r, v_cat, v_name, round(v_price, 2), v_slug, coalesce((select max(sort) + 1 from public.menu_items where restaurant_id = v_r), 0), true)
    returning * into m;
  else
    select * into m from public.menu_items where id = p_id and restaurant_id = v_r for update;
    if m.id is null then raise exception 'That dish was not found'; end if;
  end if;

  update public.menu_items set
    name = v_name, category_id = v_cat, price = round(v_price, 2),
    short_description = btrim(coalesce(p ->> 'short', '')),
    description = btrim(coalesce(p ->> 'description', '')),
    prep_minutes = least(greatest(coalesce((p ->> 'minutes')::int, m.prep_minutes, 15), 1), 180),
    is_available = coalesce((p ->> 'available')::boolean, m.is_available),
    is_popular = coalesce((p ->> 'popular')::boolean, false),
    is_spicy = coalesce((p ->> 'spicy')::boolean, false),
    is_vegetarian = coalesce((p ->> 'vegetarian')::boolean, false),
    is_signature = coalesce((p ->> 'signature')::boolean, false),
    -- a new photo replaces the website's tall and large versions too
    image_url = coalesce(v_img, image_url),
    tall_image_url = case when v_img is not null and v_img is distinct from image_url then null else tall_image_url end,
    large_image_url = case when v_img is not null and v_img is distinct from image_url then null else large_image_url end
  where id = m.id returning * into m;

  if p ? 'groups' then
    if jsonb_array_length(coalesce(p -> 'groups', '[]'::jsonb)) > 8 then raise exception 'Up to 8 groups of choices'; end if;
    delete from public.item_option_groups where menu_item_id = m.id;
    for g in select * from jsonb_array_elements(coalesce(p -> 'groups', '[]'::jsonb)) loop
      if length(btrim(coalesce(g ->> 'name', ''))) < 1 then raise exception 'Name each group of choices'; end if;
      if jsonb_array_length(coalesce(g -> 'options', '[]'::jsonb)) = 0 then raise exception 'Add at least one choice to %', g ->> 'name'; end if;
      insert into public.item_option_groups (menu_item_id, name, is_required, sort)
      values (m.id, left(btrim(g ->> 'name'), 40), coalesce((g ->> 'required')::boolean, false), gi) returning id into v_g;
      gi := gi + 1; oi := 0;
      for o in select * from jsonb_array_elements(g -> 'options') loop
        if length(btrim(coalesce(o ->> 'name', ''))) < 1 then raise exception 'Name each choice'; end if;
        insert into public.item_options (group_id, name, price_change, sort)
        values (v_g, left(btrim(o ->> 'name'), 40), least(greatest(coalesce((o ->> 'price')::numeric, 0), -100000), 100000), oi);
        oi := oi + 1;
      end loop;
    end loop;
  end if;
  return jsonb_build_object('id', m.id, 'name', m.name);
end $$;

-- A dish that was ever ordered is kept, so old orders and ratings stay whole: turn it off instead.
create or replace function public.dash_menu_item_delete(p_branch uuid, p_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); v_img text;
begin
  select image_url into v_img from public.menu_items where id = p_id and restaurant_id = v_r;
  if not found then raise exception 'That dish was not found'; end if;
  if exists (select 1 from public.order_items where menu_item_id = p_id) then
    raise exception 'This dish has been ordered before, so it stays for the records. Turn it off instead.';
  end if;
  delete from public.menu_items where id = p_id;
  return jsonb_build_object('image', v_img);
end $$;

create or replace function public.dash_menu_category_save(p_branch uuid, p_id uuid, p_name text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); v_name text := btrim(coalesce(p_name, '')); c public.menu_categories;
begin
  if length(v_name) < 2 or length(v_name) > 40 then raise exception 'Give the category a name'; end if;
  if exists (select 1 from public.menu_categories where restaurant_id = v_r and lower(name) = lower(v_name) and id is distinct from p_id) then
    raise exception 'There is already a category called %', v_name;
  end if;
  if p_id is null then
    insert into public.menu_categories (restaurant_id, name, sort)
    values (v_r, v_name, coalesce((select max(sort) + 1 from public.menu_categories where restaurant_id = v_r), 0)) returning * into c;
  else
    update public.menu_categories set name = v_name where id = p_id and restaurant_id = v_r returning * into c;
    if c.id is null then raise exception 'That category was not found'; end if;
  end if;
  return jsonb_build_object('id', c.id, 'name', c.name);
end $$;

create or replace function public.dash_menu_category_delete(p_branch uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
begin
  if exists (select 1 from public.menu_items where category_id = p_id) then raise exception 'Move or remove its dishes first'; end if;
  delete from public.menu_categories where id = p_id and restaurant_id = v_r;
end $$;

-- New order of categories, or of the dishes in one category: the ids in the order to show them.
create or replace function public.dash_menu_reorder(p_branch uuid, p_kind text, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
begin
  if p_kind = 'categories' then
    update public.menu_categories c set sort = x.n - 1 from unnest(p_ids) with ordinality x(id, n) where c.id = x.id and c.restaurant_id = v_r;
  elsif p_kind = 'items' then
    update public.menu_items m set sort = x.n - 1 from unnest(p_ids) with ordinality x(id, n) where m.id = x.id and m.restaurant_id = v_r;
  else raise exception 'Nothing to move';
  end if;
end $$;

-- ======================================================================= RECIPES
create or replace function public.dash_recipes(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.kitchen_staff(p_branch); v_boss boolean := private.is_boss(v_r);
begin
  return jsonb_build_object(
    'canCost', v_boss,
    'categories', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.sort, c.name), '[]'::jsonb) from public.menu_categories c where c.restaurant_id = v_r),
    'dishes', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'name', m.name, 'categoryId', m.category_id, 'image', coalesce(m.image_url, m.tall_image_url),
        'price', m.price, 'cost', case when v_boss then (select k.cost from public.menu_item_costs k where k.menu_item_id = m.id) end,
        'lines', (select coalesce(jsonb_agg(jsonb_build_object('item', rl.stock_item_id, 'qty', rl.qty)), '[]'::jsonb) from public.recipe_lines rl where rl.menu_item_id = m.id)
      ) order by m.sort, m.name), '[]'::jsonb) from public.menu_items m where m.restaurant_id = v_r),
    'stock', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'unit', i.unit, 'category', i.category,
        'cost', case when v_boss then i.cost end) order by i.name), '[]'::jsonb) from public.stock_items i where i.restaurant_id = v_r and i.is_active));
end $$;

-- What goes into one plate: [{item, qty}] in each item's own unit. An empty list clears the recipe.
create or replace function public.dash_recipe_save(p_branch uuid, p_item uuid, p_lines jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.kitchen_staff(p_branch); l jsonb; v_s uuid; v_q numeric;
begin
  if not exists (select 1 from public.menu_items where id = p_item and restaurant_id = v_r) then raise exception 'That dish was not found'; end if;
  if jsonb_array_length(coalesce(p_lines, '[]'::jsonb)) > 40 then raise exception 'Up to 40 ingredients'; end if;
  delete from public.recipe_lines where menu_item_id = p_item;
  for l in select * from jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) loop
    begin v_s := (l ->> 'item')::uuid; v_q := (l ->> 'qty')::numeric; exception when others then raise exception 'Check the amounts'; end;
    if not exists (select 1 from public.stock_items where id = v_s and restaurant_id = v_r and is_active) then raise exception 'Pick each ingredient from the stock list'; end if;
    if v_q is null or v_q <= 0 or v_q > 1000 then raise exception 'Type how much of each ingredient one plate uses'; end if;
    insert into public.recipe_lines (menu_item_id, stock_item_id, qty) values (p_item, v_s, round(v_q, 4))
    on conflict (menu_item_id, stock_item_id) do update set qty = public.recipe_lines.qty + excluded.qty;
  end loop;
  if exists (select 1 from public.recipe_lines where menu_item_id = p_item) then perform private.recost(v_r, null, p_item); end if;
  return jsonb_build_object('id', p_item, 'cost', case when private.is_boss(v_r) then (select cost from public.menu_item_costs where menu_item_id = p_item) end);
end $$;

-- ======================================================================= INVENTORY
create or replace function public.dash_stock(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.kitchen_staff(p_branch); v_boss boolean := private.is_boss(v_r);
  v_week timestamptz := private.pk_at(private.pk_date() - 6);
begin
  return (
    with lv as (select * from private.stock_levels(p_branch)),
    it as (
      select i.*, lv.on_hand, lv.counted_at, s.name supplier,
        (select count(*) from public.recipe_lines rl where rl.stock_item_id = i.id) dishes,
        private.recipe_use(p_branch, i.id, v_week) used_week
      from public.stock_items i join lv on lv.item_id = i.id left join public.suppliers s on s.id = i.supplier_id
      where i.restaurant_id = v_r and i.is_active)
    select jsonb_build_object(
      'canCost', v_boss,
      'items', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'unit', unit, 'category', category,
          'cost', case when v_boss then cost end, 'par', par, 'onHand', round(on_hand, 3), 'countedAt', counted_at,
          'supplierId', supplier_id, 'supplier', supplier, 'dishes', dishes, 'usedWeek', round(used_week, 3)) order by name) from it), '[]'::jsonb),
      'value', case when v_boss then coalesce((select round(sum(greatest(on_hand, 0) * cost)) from it), 0) end,
      'low', (select count(*) from it where par > 0 and on_hand <= par),
      'out', (select count(*) from it where on_hand <= 0),
      'wastedWeek', case when v_boss then coalesce((select round(sum(-m.qty * m.cost)) from public.stock_moves m
                      where m.branch_id = p_branch and m.kind = 'waste' and m.at >= v_week), 0) end,
      'lastCount', (select max(at) from public.stock_moves where branch_id = p_branch and kind = 'count'),
      'suppliers', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name) order by s.name), '[]'::jsonb) from public.suppliers s where s.restaurant_id = v_r and s.is_active),
      'moves', (select coalesce(jsonb_agg(x order by x.at desc), '[]'::jsonb) from (
          select m.id, m.kind, m.qty, m.expected, m.reason, m.note, m.at, i.name item, i.unit,
            case when v_boss then round(m.cost * case when m.kind = 'count' then coalesce(m.qty - m.expected, 0) else m.qty end) end value,
            coalesce((select st.full_name from public.staff st where st.user_id = m.created_by and st.restaurant_id = v_r limit 1), '') who
          from public.stock_moves m join public.stock_items i on i.id = m.stock_item_id
          where m.branch_id = p_branch order by m.at desc limit 40) x)));
end $$;

-- Add or change a stock item. p: name, unit, category, cost, par, supplierId, start (what is on the shelf now, new items only).
create or replace function public.dash_stock_item_save(p_branch uuid, p_id uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.kitchen_staff(p_branch); v_boss boolean := private.is_boss(v_r); i public.stock_items;
  v_name text := btrim(coalesce(p ->> 'name', '')); v_cost numeric; v_par numeric; v_start numeric; v_sup uuid;
begin
  if length(v_name) < 2 or length(v_name) > 60 then raise exception 'Give the item a name'; end if;
  if coalesce(p ->> 'unit', '') not in ('kg', 'L', 'pcs', 'dozen', 'pack') then raise exception 'Pick a unit'; end if;
  if coalesce(p ->> 'category', 'other') not in ('meat', 'produce', 'dairy', 'dry', 'spices', 'drinks', 'packaging', 'other') then raise exception 'Pick a group'; end if;
  begin v_cost := nullif(p ->> 'cost', '')::numeric; v_par := coalesce(nullif(p ->> 'par', '')::numeric, 0); v_start := nullif(p ->> 'start', '')::numeric;
  exception when others then raise exception 'Check the numbers'; end;
  if v_cost is not null and (v_cost < 0 or v_cost > 1000000) then raise exception 'Type the cost in rupees'; end if;
  if v_par < 0 or v_par > 100000 then raise exception 'Check the low stock level'; end if;
  begin v_sup := nullif(p ->> 'supplierId', '')::uuid; exception when others then v_sup := null; end;
  if v_sup is not null and not exists (select 1 from public.suppliers where id = v_sup and restaurant_id = v_r) then v_sup := null; end if;
  if exists (select 1 from public.stock_items where restaurant_id = v_r and is_active and lower(name) = lower(v_name) and id is distinct from p_id) then
    raise exception 'There is already an item called %', v_name;
  end if;

  if p_id is null then
    insert into public.stock_items (restaurant_id, name, unit, category, cost, par, supplier_id)
    values (v_r, v_name, p ->> 'unit', coalesce(p ->> 'category', 'other'), case when v_boss then coalesce(v_cost, 0) else 0 end, v_par, v_sup)
    returning * into i;
    if v_start is not null and v_start >= 0 then
      insert into public.stock_moves (restaurant_id, branch_id, stock_item_id, kind, qty, expected, cost, note, created_by)
      values (v_r, p_branch, i.id, 'count', round(v_start, 3), round(v_start, 3), i.cost, 'Starting amount', auth.uid());
    end if;
  else
    update public.stock_items set name = v_name, unit = p ->> 'unit', category = coalesce(p ->> 'category', 'other'), par = v_par, supplier_id = v_sup,
      cost = case when v_boss and v_cost is not null then round(v_cost, 2) else cost end, updated_at = now()
    where id = p_id and restaurant_id = v_r and is_active returning * into i;
    if i.id is null then raise exception 'That item was not found'; end if;
    if v_boss then perform private.recost(v_r, i.id); end if;
  end if;
  return jsonb_build_object('id', i.id, 'name', i.name);
end $$;

-- Items in recipes or orders are kept for the records and just leave the list.
create or replace function public.dash_stock_item_delete(p_branch uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
begin
  if not exists (select 1 from public.stock_items where id = p_id and restaurant_id = v_r) then raise exception 'That item was not found'; end if;
  if exists (select 1 from public.purchase_lines where stock_item_id = p_id) or exists (select 1 from public.stock_moves where stock_item_id = p_id) then
    delete from public.recipe_lines where stock_item_id = p_id;
    update public.stock_items set is_active = false, updated_at = now() where id = p_id;
    perform private.recost(v_r);
  else
    delete from public.stock_items where id = p_id;
    perform private.recost(v_r);
  end if;
end $$;

-- A stock count: [{item, qty}] of what is on the shelf. Saves what the numbers said too, to see what went missing.
create or replace function public.dash_stock_count(p_branch uuid, p_counts jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.kitchen_staff(p_branch); l jsonb; v_s uuid; v_q numeric; n int := 0; v_now timestamptz := now();
begin
  if jsonb_array_length(coalesce(p_counts, '[]'::jsonb)) = 0 then raise exception 'Type at least one amount'; end if;
  for l in select * from jsonb_array_elements(p_counts) loop
    begin v_s := (l ->> 'item')::uuid; v_q := (l ->> 'qty')::numeric; exception when others then raise exception 'Check the amounts'; end;
    if v_q is null or v_q < 0 or v_q > 100000 then raise exception 'Check the amounts'; end if;
    insert into public.stock_moves (restaurant_id, branch_id, stock_item_id, kind, qty, expected, cost, created_by, at)
    select v_r, p_branch, i.id, 'count', round(v_q, 3), round(lv.on_hand, 3), i.cost, auth.uid(), v_now
    from public.stock_items i join private.stock_levels(p_branch) lv on lv.item_id = i.id
    where i.id = v_s and i.restaurant_id = v_r and i.is_active;
    if found then n := n + 1; end if;
  end loop;
  return jsonb_build_object('counted', n);
end $$;

-- Thrown away: spoiled, cooked wrong, or left over.
create or replace function public.dash_stock_waste(p_branch uuid, p_item uuid, p_qty numeric, p_reason text, p_note text default null) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.kitchen_staff(p_branch); i public.stock_items;
begin
  select * into i from public.stock_items where id = p_item and restaurant_id = v_r and is_active;
  if i.id is null then raise exception 'Pick an item'; end if;
  if p_qty is null or p_qty <= 0 or p_qty > 100000 then raise exception 'Type how much was thrown away'; end if;
  if coalesce(p_reason, '') not in ('spoiled', 'cooked', 'left', 'other') then raise exception 'Say why'; end if;
  insert into public.stock_moves (restaurant_id, branch_id, stock_item_id, kind, qty, reason, cost, note, created_by)
  values (v_r, p_branch, i.id, 'waste', -round(p_qty, 3), p_reason, i.cost, nullif(left(btrim(coalesce(p_note, '')), 200), ''), auth.uid());
end $$;

-- ======================================================================= PURCHASING
create or replace function private.po_json(p public.purchase_orders) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'no', p.po_no, 'status', p.status, 'supplierId', p.supplier_id,
    'supplier', (select s.name from public.suppliers s where s.id = p.supplier_id),
    'phone', (select s.phone from public.suppliers s where s.id = p.supplier_id),
    'expected', p.expected_on, 'note', p.note, 'total', p.total, 'createdAt', p.created_at, 'orderedAt', p.ordered_at, 'receivedAt', p.received_at,
    'expense', p.expense_id is not null,
    'lines', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'item', l.stock_item_id, 'name', i.name, 'unit', i.unit,
        'qty', l.qty, 'cost', l.cost, 'received', l.received_qty) order by i.name), '[]'::jsonb)
      from public.purchase_lines l join public.stock_items i on i.id = l.stock_item_id where l.po_id = p.id));
$$;

create or replace function public.dash_purchasing(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); v_month timestamptz := private.pk_at(date_trunc('month', private.pk_date())::date);
begin
  return (
    with lv as (select * from private.stock_levels(p_branch))
    select jsonb_build_object(
      'orders', (select coalesce(jsonb_agg(private.po_json(p) order by (p.status in ('draft', 'ordered')) desc, p.created_at desc), '[]'::jsonb)
                 from public.purchase_orders p where p.id in (select id from public.purchase_orders where branch_id = p_branch order by created_at desc limit 60)),
      'suppliers', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'contact', s.contact, 'phone', s.phone, 'note', s.note,
            'items', (select count(*) from public.stock_items i where i.supplier_id = s.id and i.is_active),
            'open', (select count(*) from public.purchase_orders p where p.supplier_id = s.id and p.branch_id = p_branch and p.status in ('draft', 'ordered')),
            'spent', (select coalesce(sum(p.total), 0) from public.purchase_orders p where p.supplier_id = s.id and p.branch_id = p_branch and p.status = 'received' and p.received_at >= v_month)
          ) order by s.name), '[]'::jsonb) from public.suppliers s where s.restaurant_id = v_r and s.is_active),
      'stock', (select coalesce(jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'unit', i.unit, 'cost', i.cost, 'par', i.par,
            'onHand', round(lv.on_hand, 3), 'supplierId', i.supplier_id) order by i.name), '[]'::jsonb)
          from public.stock_items i join lv on lv.item_id = i.id where i.restaurant_id = v_r and i.is_active),
      'open', (select count(*) from public.purchase_orders where branch_id = p_branch and status = 'ordered'),
      'drafts', (select count(*) from public.purchase_orders where branch_id = p_branch and status = 'draft'),
      'spentMonth', (select coalesce(sum(total), 0) from public.purchase_orders where branch_id = p_branch and status = 'received' and received_at >= v_month),
      'dueValue', (select coalesce(sum(total), 0) from public.purchase_orders where branch_id = p_branch and status = 'ordered'))
  );
end $$;

-- Save a purchase order. p_lines: [{item, qty, cost}]. p_send true marks it ordered (sent to the supplier).
create or replace function public.dash_po_save(p_branch uuid, p_id uuid, p_supplier uuid, p_expected date, p_note text, p_lines jsonb, p_send boolean default false) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); po public.purchase_orders; l jsonb; v_s uuid; v_q numeric; v_c numeric;
begin
  if not exists (select 1 from public.suppliers where id = p_supplier and restaurant_id = v_r and is_active) then raise exception 'Pick a supplier'; end if;
  if jsonb_array_length(coalesce(p_lines, '[]'::jsonb)) = 0 then raise exception 'Add at least one item'; end if;
  if jsonb_array_length(p_lines) > 60 then raise exception 'Up to 60 items in one order'; end if;
  if p_expected is not null and (p_expected < private.pk_date() - 1 or p_expected > private.pk_date() + 90) then raise exception 'Pick a delivery day in the next three months'; end if;
  if p_id is null then
    insert into public.purchase_orders (restaurant_id, branch_id, supplier_id, created_by) values (v_r, p_branch, p_supplier, auth.uid()) returning * into po;
  else
    select * into po from public.purchase_orders where id = p_id and branch_id = p_branch for update;
    if po.id is null then raise exception 'That order was not found'; end if;
    if po.status not in ('draft', 'ordered') then raise exception 'This order is already %', po.status; end if;
  end if;
  delete from public.purchase_lines where po_id = po.id;
  for l in select * from jsonb_array_elements(p_lines) loop
    begin v_s := (l ->> 'item')::uuid; v_q := (l ->> 'qty')::numeric; v_c := (l ->> 'cost')::numeric; exception when others then raise exception 'Check the amounts'; end;
    if not exists (select 1 from public.stock_items where id = v_s and restaurant_id = v_r and is_active) then raise exception 'Pick each item from the stock list'; end if;
    if v_q is null or v_q <= 0 or v_q > 100000 then raise exception 'Type how much of each item to order'; end if;
    if v_c is null or v_c < 0 or v_c > 1000000 then raise exception 'Type the price of each item'; end if;
    insert into public.purchase_lines (po_id, stock_item_id, qty, cost) values (po.id, v_s, round(v_q, 3), round(v_c, 2));
  end loop;
  update public.purchase_orders set supplier_id = p_supplier, expected_on = p_expected, note = nullif(left(btrim(coalesce(p_note, '')), 300), ''),
    total = (select coalesce(round(sum(qty * cost), 2), 0) from public.purchase_lines where po_id = po.id),
    status = case when p_send then 'ordered' else status end,
    ordered_at = case when p_send and ordered_at is null then now() else ordered_at end
  where id = po.id returning * into po;
  return private.po_json(po);
end $$;

-- The delivery came. p_lines: [{id, qty, cost}] as it arrived. p_paid_from adds a Food expense (null: do not).
create or replace function public.dash_po_receive(p_id uuid, p_lines jsonb, p_paid_from text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare po public.purchase_orders; v_r uuid; l jsonb; pl public.purchase_lines; v_q numeric; v_c numeric; v_total numeric; v_exp uuid; v_sup text;
begin
  select * into po from public.purchase_orders where id = p_id for update;
  if po.id is null then raise exception 'That order was not found'; end if;
  v_r := private.fin_boss(po.branch_id);
  if po.status not in ('draft', 'ordered') then raise exception 'This order is already %', po.status; end if;
  if p_paid_from is not null and p_paid_from not in ('cash', 'bank', 'wallet', 'owner', 'unpaid') then raise exception 'Say how it was paid'; end if;
  for l in select * from jsonb_array_elements(coalesce(p_lines, '[]'::jsonb)) loop
    begin v_q := (l ->> 'qty')::numeric; v_c := (l ->> 'cost')::numeric; exception when others then raise exception 'Check the amounts'; end;
    if v_q is null or v_q < 0 or v_q > 100000 or v_c is null or v_c < 0 or v_c > 1000000 then raise exception 'Check the amounts'; end if;
    update public.purchase_lines set received_qty = round(v_q, 3), cost = round(v_c, 2) where id = (l ->> 'id')::uuid and po_id = po.id;
  end loop;
  update public.purchase_lines set received_qty = qty where po_id = po.id and received_qty is null;

  for pl in select * from public.purchase_lines where po_id = po.id and received_qty > 0 loop
    insert into public.stock_moves (restaurant_id, branch_id, stock_item_id, kind, qty, cost, po_id, note, created_by)
    values (v_r, po.branch_id, pl.stock_item_id, 'received', pl.received_qty, pl.cost, po.id, 'PO-' || po.po_no, auth.uid());
    update public.stock_items set cost = pl.cost, updated_at = now() where id = pl.stock_item_id and pl.cost > 0;
    perform private.recost(v_r, pl.stock_item_id);
  end loop;

  select coalesce(round(sum(received_qty * cost), 2), 0) into v_total from public.purchase_lines where po_id = po.id;
  select name into v_sup from public.suppliers where id = po.supplier_id;
  if p_paid_from is not null and v_total > 0 then
    insert into public.expenses (restaurant_id, branch_id, title, amount, spent_on, category, paid_from, created_by)
    values (v_r, po.branch_id, left('PO-' || po.po_no || ' ' || coalesce(v_sup, 'Supplier'), 80), v_total, private.pk_date(), 'food', p_paid_from, auth.uid())
    returning id into v_exp;
  end if;
  update public.purchase_orders set status = 'received', received_at = now(), received_by = auth.uid(), total = v_total, expense_id = v_exp
  where id = po.id returning * into po;
  return private.po_json(po);
end $$;

create or replace function public.dash_po_cancel(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare po public.purchase_orders;
begin
  select * into po from public.purchase_orders where id = p_id for update;
  if po.id is null then raise exception 'That order was not found'; end if;
  perform private.fin_boss(po.branch_id);
  if po.status = 'received' then raise exception 'This order was already received'; end if;
  if po.status = 'draft' then delete from public.purchase_orders where id = p_id;
  else update public.purchase_orders set status = 'cancelled' where id = p_id; end if;
end $$;

create or replace function public.dash_supplier_save(p_branch uuid, p_id uuid, p_name text, p_contact text, p_phone text, p_note text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); s public.suppliers; v_name text := btrim(coalesce(p_name, ''));
  v_phone text := nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g'), '');
begin
  if length(v_name) < 2 or length(v_name) > 80 then raise exception 'Give the supplier a name'; end if;
  if v_phone is not null and length(v_phone) not between 7 and 16 then raise exception 'Check the phone number'; end if;
  if p_id is null then
    insert into public.suppliers (restaurant_id, name, contact, phone, note) values (v_r, v_name, nullif(left(btrim(coalesce(p_contact, '')), 80), ''), v_phone, nullif(left(btrim(coalesce(p_note, '')), 300), ''))
    returning * into s;
  else
    update public.suppliers set name = v_name, contact = nullif(left(btrim(coalesce(p_contact, '')), 80), ''), phone = v_phone, note = nullif(left(btrim(coalesce(p_note, '')), 300), '')
    where id = p_id and restaurant_id = v_r returning * into s;
    if s.id is null then raise exception 'That supplier was not found'; end if;
  end if;
  return jsonb_build_object('id', s.id, 'name', s.name);
end $$;

create or replace function public.dash_supplier_delete(p_branch uuid, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
begin
  if exists (select 1 from public.purchase_orders where supplier_id = p_id and status in ('draft', 'ordered')) then raise exception 'Finish or cancel its open orders first'; end if;
  if exists (select 1 from public.purchase_orders where supplier_id = p_id) then
    update public.suppliers set is_active = false where id = p_id and restaurant_id = v_r;
  else
    delete from public.suppliers where id = p_id and restaurant_id = v_r;
  end if;
  update public.stock_items set supplier_id = null where supplier_id = p_id and restaurant_id = v_r;
end $$;

-- ======================================================================= the Inventory report (finance)
create or replace function public.dash_fin_inventory(p_branch uuid, p_month date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
  v_m date := date_trunc('month', coalesce(p_month, private.pk_date()))::date;
  v_a timestamptz := private.pk_at(v_m); v_b timestamptz := least(private.pk_at((v_m + interval '1 month')::date), now() + interval '1 minute');
  v_used numeric; v_days numeric;
begin
  select coalesce(sum(private.recipe_use(p_branch, i.id, v_a, v_b) * i.cost), 0) into v_used from public.stock_items i where i.restaurant_id = v_r;
  v_days := greatest(extract(epoch from (v_b - v_a)) / 86400, 1);
  return jsonb_build_object(
    'month', v_m,
    'used', round(v_used),
    'sales', private.branch_sales(p_branch, v_a, v_b),
    'wasted', (select coalesce(round(sum(-qty * cost)), 0) from public.stock_moves where branch_id = p_branch and kind = 'waste' and at >= v_a and at < v_b),
    'missing', (select coalesce(round(sum(greatest(expected - qty, 0) * cost)), 0) from public.stock_moves where branch_id = p_branch and kind = 'count' and at >= v_a and at < v_b and expected is not null),
    'goal', null,
    'stockDays', case when v_used > 0 then round((select coalesce(sum(greatest(lv.on_hand, 0) * i.cost), 0) from private.stock_levels(p_branch) lv join public.stock_items i on i.id = lv.item_id) / (v_used / v_days), 1) end,
    'weeks', (select coalesce(jsonb_agg(jsonb_build_object('label', 'Week ' || extract(week from w)::int,
        'used', (select coalesce(round(sum(private.recipe_use(p_branch, i.id, greatest(w, v_a), least(w + interval '7 days', v_b)) * i.cost)), 0) from public.stock_items i where i.restaurant_id = v_r),
        'bought', (select coalesce(round(sum(qty * cost)), 0) from public.stock_moves where branch_id = p_branch and kind = 'received' and at >= greatest(w, v_a) and at < least(w + interval '7 days', v_b))
      ) order by w), '[]'::jsonb)
      from generate_series(date_trunc('week', v_a), v_b - interval '1 second', interval '7 days') w),
    'why', (select jsonb_build_object(
        'spoiled', coalesce(round(sum(-qty * cost) filter (where reason = 'spoiled')), 0),
        'cooked', coalesce(round(sum(-qty * cost) filter (where reason = 'cooked')), 0),
        'left', coalesce(round(sum(-qty * cost) filter (where reason in ('left', 'other'))), 0))
      from public.stock_moves where branch_id = p_branch and kind = 'waste' and at >= v_a and at < v_b),
    'gaps', (select coalesce(jsonb_agg(jsonb_build_object('item', i.name, 'should', m.expected, 'counted', m.qty, 'unit', i.unit, 'cost', m.cost) order by (m.expected - m.qty) * m.cost desc), '[]'::jsonb)
      from (select distinct on (stock_item_id) * from public.stock_moves where branch_id = p_branch and kind = 'count' and at >= v_a and at < v_b and expected is not null and expected > qty
            order by stock_item_id, at desc) m join public.stock_items i on i.id = m.stock_item_id),
    'tracked', exists (select 1 from public.stock_items where restaurant_id = v_r and is_active));
end $$;

-- ---------- who may call what
revoke all on function public.dash_menu_admin, public.dash_menu_item_save, public.dash_menu_item_delete, public.dash_menu_category_save,
  public.dash_menu_category_delete, public.dash_menu_reorder, public.dash_recipes, public.dash_recipe_save, public.dash_stock,
  public.dash_stock_item_save, public.dash_stock_item_delete, public.dash_stock_count, public.dash_stock_waste, public.dash_purchasing,
  public.dash_po_save, public.dash_po_receive, public.dash_po_cancel, public.dash_supplier_save, public.dash_supplier_delete, public.dash_fin_inventory from public, anon;
grant execute on function public.dash_menu_admin, public.dash_menu_item_save, public.dash_menu_item_delete, public.dash_menu_category_save,
  public.dash_menu_category_delete, public.dash_menu_reorder, public.dash_recipes, public.dash_recipe_save, public.dash_stock,
  public.dash_stock_item_save, public.dash_stock_item_delete, public.dash_stock_count, public.dash_stock_waste, public.dash_purchasing,
  public.dash_po_save, public.dash_po_receive, public.dash_po_cancel, public.dash_supplier_save, public.dash_supplier_delete, public.dash_fin_inventory to authenticated;
revoke all on function private.is_boss, private.kitchen_staff, private.slugify, private.recipe_use, private.stock_levels, private.recost, private.po_json from public, anon;
