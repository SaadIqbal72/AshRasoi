-- RestoraOS 2/3: table visits, orders, kitchen status, payments and ratings
create type public.session_status as enum ('open', 'bill_requested', 'closed');
create type public.order_status as enum ('new', 'accepted', 'cooking', 'ready', 'served', 'cancelled');
create type public.service_kind as enum ('waiter', 'bill');
create type public.payment_method as enum ('cash', 'card', 'wallet');

-- one visit at one table. Everyone who scans the same code shares it.
create table public.table_sessions (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  table_id uuid not null references public.dining_tables on delete cascade,
  guest_key uuid not null unique default gen_random_uuid(),
  status public.session_status not null default 'open',
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);
create unique index one_open_visit_per_table on public.table_sessions (table_id) where status <> 'closed';
create index on public.table_sessions (restaurant_id, status);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_no bigint generated always as identity (start with 1001) unique,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  session_id uuid not null references public.table_sessions on delete cascade,
  request_id uuid not null,
  status public.order_status not null default 'new',
  note text not null default '' check (length(note) <= 300),
  total numeric(10,2) not null default 0,
  estimated_minutes integer not null default 15,
  placed_at timestamptz not null default now(),
  -- the same tap sent twice must not create two orders
  unique (session_id, request_id)
);
create index on public.orders (restaurant_id, status, placed_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  menu_item_id uuid references public.menu_items on delete set null,
  -- name and price are copied, so old bills never change when the menu does
  name text not null,
  options text not null default '',
  quantity integer not null check (quantity between 1 and 20),
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) generated always as (unit_price * quantity) stored
);
create index on public.order_items (order_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  status public.order_status not null,
  changed_by uuid,
  at timestamptz not null default now()
);
create index on public.order_events (order_id);

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  session_id uuid not null references public.table_sessions on delete cascade,
  kind public.service_kind not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index one_open_request_per_kind on public.service_requests (session_id, kind) where not is_done;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  session_id uuid not null references public.table_sessions on delete restrict,
  method public.payment_method not null,
  amount numeric(10,2) not null check (amount > 0),
  taken_by uuid default auth.uid(),
  paid_at timestamptz not null default now()
);
create index on public.payments (session_id);

create table public.meal_ratings (
  order_item_id uuid primary key references public.order_items on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  menu_item_id uuid references public.menu_items on delete cascade,
  stars integer not null check (stars between 1 and 5),
  comment text not null default '' check (length(comment) <= 300),
  created_at timestamptz not null default now()
);
create index on public.meal_ratings (menu_item_id);

-- keep a history of every status change
create function private.log_order_status() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, restaurant_id, status, changed_by)
    values (new.id, new.restaurant_id, new.status, auth.uid());
  end if;
  return new;
end $$;
create trigger log_order_status after insert or update of status on public.orders
  for each row execute function private.log_order_status();

-- keep the average rating on the dish up to date
create function private.refresh_rating() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.menu_items m set
      rating_avg = round((m.rating_avg * m.rating_count + new.stars) / (m.rating_count + 1), 1),
      rating_count = m.rating_count + 1
    where m.id = new.menu_item_id;
  end if;
  return new;
end $$;
create trigger refresh_rating after insert on public.meal_ratings
  for each row execute function private.refresh_rating();
