-- RestoraOS 1/3: restaurants, staff, tables and menu
create schema if not exists private;

create type public.staff_role as enum ('owner', 'manager', 'cashier', 'waiter', 'chef');

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  currency text not null default 'PKR',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  name text not null,
  address text,
  phone text,
  created_at timestamptz not null default now(),
  unique (restaurant_id, name)
);

create table public.staff (
  user_id uuid not null references auth.users on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid references public.branches on delete set null,
  role public.staff_role not null,
  full_name text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);
create index on public.staff (restaurant_id);

create table public.dining_tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  number integer not null check (number > 0),
  area text not null default 'Main hall',
  seats integer not null default 4 check (seats > 0),
  -- secret inside the QR link, so nobody can guess another table
  qr_token text not null unique default replace(gen_random_uuid()::text, '-', ''),
  is_active boolean not null default true,
  unique (branch_id, number)
);
create index on public.dining_tables (restaurant_id);

create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  name text not null,
  image_url text,
  sort integer not null default 0,
  unique (restaurant_id, name)
);

create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  category_id uuid not null references public.menu_categories on delete restrict,
  name text not null,
  short_description text not null default '',
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  image_url text,
  prep_minutes integer not null default 15 check (prep_minutes between 0 and 240),
  is_available boolean not null default true,
  is_popular boolean not null default false,
  rating_avg numeric(2,1) not null default 0,
  rating_count integer not null default 0,
  sort integer not null default 0,
  unique (restaurant_id, name)
);
create index on public.menu_items (category_id);

create table public.item_option_groups (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items on delete cascade,
  name text not null,
  is_required boolean not null default true,
  sort integer not null default 0,
  unique (menu_item_id, name)
);

create table public.item_options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.item_option_groups on delete cascade,
  name text not null,
  detail text not null default '',
  price_change numeric(10,2) not null default 0,
  sort integer not null default 0,
  unique (group_id, name)
);
