-- Finance for the RestoraOS dashboard: Analytics, Expenses (with receipt photos) and the Reports
-- (Sales, Profit and loss, Employees, Products). Pakistan time. Owners and managers only.
--
--  * Sales are orders that were not cancelled, by the time they were placed (the same rule as the other screens).
--  * Expenses belong to a branch. A week runs Sunday to Saturday. "Repeats every week" adds a copy each Saturday.
--  * Dish costs live in their own table, so the public menu never shows them.
--  * Salaries in Profit and loss: the payslip when one was paid, otherwise the pay worked out so far.
--  * Tables are reached through these functions only (row-level security on, no policies).

-- ---------- tables
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid not null references public.branches on delete cascade,
  title text not null check (length(btrim(title)) between 2 and 80),
  amount numeric(12,2) not null check (amount > 0 and amount <= 100000000),
  spent_on date not null,
  category text not null check (category in ('food', 'utilities', 'rent', 'repairs', 'marketing', 'delivery', 'other')),
  paid_from text not null default 'cash' check (paid_from in ('cash', 'bank', 'wallet', 'owner', 'unpaid')),
  receipt_path text check (receipt_path is null or length(receipt_path) <= 200),
  repeats boolean not null default false,
  series_id uuid,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists expenses_branch_day_idx on public.expenses (branch_id, spent_on);
create index if not exists expenses_series_idx on public.expenses (series_id) where series_id is not null;
alter table public.expenses enable row level security;

create table if not exists public.menu_item_costs (
  menu_item_id uuid primary key references public.menu_items on delete cascade,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  cost numeric(10,2) not null check (cost >= 0 and cost <= 1000000),
  updated_by uuid,
  updated_at timestamptz not null default now()
);
alter table public.menu_item_costs enable row level security;

-- ---------- receipt photos: a private bucket, files under "<restaurant id>/"
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('expense-receipts', 'expense-receipts', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;

create or replace function private.receipt_boss(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  begin v := split_part(p_name, '/', 1)::uuid; exception when others then return false; end;
  return private.has_role(v, array['owner', 'manager']::public.staff_role[]);
end $$;
grant execute on function private.receipt_boss to authenticated;

drop policy if exists "bosses add receipts" on storage.objects;
drop policy if exists "bosses see receipts" on storage.objects;
drop policy if exists "bosses remove receipts" on storage.objects;
create policy "bosses add receipts" on storage.objects for insert to authenticated with check (bucket_id = 'expense-receipts' and private.receipt_boss(name));
create policy "bosses see receipts" on storage.objects for select to authenticated using (bucket_id = 'expense-receipts' and private.receipt_boss(name));
create policy "bosses remove receipts" on storage.objects for delete to authenticated using (bucket_id = 'expense-receipts' and private.receipt_boss(name));

-- ---------- helpers
create or replace function private.fin_boss(p_branch uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select private.branch_restaurant(p_branch, array['owner', 'manager']::public.staff_role[]);
$$;

create or replace function private.pk_date() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Karachi')::date;
$$;

create or replace function private.pk_at(p_day date) returns timestamptz language sql immutable set search_path = '' as $$
  select p_day::timestamp at time zone 'Asia/Karachi';
$$;

create or replace function private.branch_sales(p_branch uuid, p_from timestamptz, p_to timestamptz) returns numeric
language sql stable security definer set search_path = '' as $$
  select coalesce(sum(total), 0) from public.orders where branch_id = p_branch and status <> 'cancelled' and placed_at >= p_from and placed_at < p_to;
$$;

-- People whose time and pay count for a branch: those working there, plus (when there is one branch) those with no branch.
create or replace function private.branch_people(p_branch uuid) returns setof public.staff
language sql stable security definer set search_path = '' as $$
  select s.* from public.staff s join public.branches b on b.id = p_branch and b.restaurant_id = s.restaurant_id
  where s.branch_id = p_branch
     or (s.branch_id is null and (select count(*) from public.branches x where x.restaurant_id = b.restaurant_id) = 1);
$$;

create or replace function private.expense_json(e public.expenses) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'title', e.title, 'amount', e.amount, 'date', e.spent_on, 'category', e.category,
    'paidFrom', e.paid_from, 'paid', e.paid_from <> 'unpaid', 'receipt', e.receipt_path, 'repeats', e.repeats);
$$;

-- Copies of repeating expenses, one each Saturday, up to today. The latest copy carries the switch.
create or replace function private.expense_repeat(p_branch uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare e public.expenses; v_next date; v_today date := private.pk_date(); n int;
begin
  for e in select * from public.expenses where branch_id = p_branch and repeats loop
    v_next := e.spent_on + ((6 - extract(dow from e.spent_on)::int + 7) % 7);
    if v_next = e.spent_on then v_next := v_next + 7; end if;
    n := 0;
    while v_next <= v_today and n < 12 loop
      update public.expenses set repeats = false where id = e.id;
      insert into public.expenses (restaurant_id, branch_id, title, amount, spent_on, category, paid_from, repeats, series_id, created_by)
      values (e.restaurant_id, e.branch_id, e.title, e.amount, v_next, e.category, e.paid_from, true, coalesce(e.series_id, e.id), e.created_by)
      returning * into e;
      v_next := v_next + 7; n := n + 1;
    end loop;
  end loop;
end $$;

-- ---------- expenses
-- One week, Sunday to Saturday, that holds p_day.
create or replace function public.dash_expenses(p_branch uuid, p_day date default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
  v_day date := coalesce(p_day, private.pk_date());
  v_from date := v_day - extract(dow from v_day)::int;
  v_to date := v_from + 6;
begin
  perform private.expense_repeat(p_branch);
  return (
    with e as (select * from public.expenses where branch_id = p_branch and spent_on between v_from and v_to)
    select jsonb_build_object(
      'from', v_from, 'to', v_to, 'today', private.pk_date(),
      'total', coalesce((select sum(amount) from e), 0),
      'unpaid', coalesce((select sum(amount) from e where paid_from = 'unpaid'), 0),
      'byCategory', coalesce((select jsonb_object_agg(category, s) from (select category, sum(amount) s from e group by category) c), '{}'::jsonb),
      'byDay', (select jsonb_agg(jsonb_build_object('day', d::date, 'amount', coalesce((select sum(amount) from e where spent_on = d::date), 0)) order by d)
                from generate_series(v_from, v_to, interval '1 day') d),
      'list', coalesce((select jsonb_agg(private.expense_json(e) order by e.spent_on desc, e.created_at desc) from e), '[]'::jsonb)));
end $$;

create or replace function public.dash_expense_save(p_branch uuid, p_id uuid, p_title text, p_amount numeric, p_date date,
  p_category text, p_paid_from text, p_repeats boolean, p_receipt text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch); e public.expenses; v_today date := private.pk_date();
begin
  if length(btrim(coalesce(p_title, ''))) < 2 then raise exception 'Say what it was for'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000 then raise exception 'Type the amount in rupees'; end if;
  if p_date is null or p_date > v_today + 1 or p_date < v_today - 400 then raise exception 'Pick a date in the last year'; end if;
  if p_category not in ('food', 'utilities', 'rent', 'repairs', 'marketing', 'delivery', 'other') then raise exception 'Pick a category'; end if;
  if p_paid_from not in ('cash', 'bank', 'wallet', 'owner', 'unpaid') then raise exception 'Pick where the money came from'; end if;
  if p_receipt is not null and p_receipt <> '' and split_part(p_receipt, '/', 1) <> v_r::text then raise exception 'That receipt is not for this restaurant'; end if;
  if p_id is null then
    insert into public.expenses (restaurant_id, branch_id, title, amount, spent_on, category, paid_from, receipt_path, repeats, created_by)
    values (v_r, p_branch, btrim(p_title), round(p_amount, 2), p_date, p_category, p_paid_from, nullif(p_receipt, ''), coalesce(p_repeats, false), auth.uid())
    returning * into e;
    if e.repeats then update public.expenses set series_id = id where id = e.id returning * into e; end if;
  else
    select * into e from public.expenses where id = p_id and branch_id = p_branch;
    if e.id is null then raise exception 'That expense was not found'; end if;
    update public.expenses set title = btrim(p_title), amount = round(p_amount, 2), spent_on = p_date, category = p_category, paid_from = p_paid_from,
      receipt_path = case when p_receipt is null then receipt_path else nullif(p_receipt, '') end,
      repeats = coalesce(p_repeats, false), series_id = case when coalesce(p_repeats, false) then coalesce(series_id, id) else series_id end, updated_at = now()
    where id = p_id returning * into e;
  end if;
  return private.expense_json(e);
end $$;

-- Removes an expense and gives back its receipt path, so the file can go too.
create or replace function public.dash_expense_delete(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare e public.expenses;
begin
  select * into e from public.expenses where id = p_id;
  if e.id is null then raise exception 'That expense was not found'; end if;
  perform private.fin_boss(e.branch_id);
  delete from public.expenses where id = p_id;
  return e.receipt_path;
end $$;

-- The receipt path of an expense, for a short-lived link.
create or replace function public.dash_expense_receipt(p_id uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare e public.expenses;
begin
  select * into e from public.expenses where id = p_id;
  if e.id is null then raise exception 'That expense was not found'; end if;
  perform private.fin_boss(e.branch_id);
  return e.receipt_path;
end $$;

-- ---------- sales report: the last p_days days, today included
create or replace function public.dash_fin_sales(p_branch uuid, p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
  v_n int := least(greatest(coalesce(p_days, 7), 1), 92);
  v_today date := private.pk_date();
  v_d0 date := v_today - (v_n - 1);
  v_a timestamptz := private.pk_at(v_d0);
  v_b timestamptz := private.pk_at(v_today + 1);
  v_pa timestamptz := private.pk_at(v_d0 - v_n);
begin
  return (
    with o as (
      select x.*, (x.placed_at at time zone 'Asia/Karachi') lt,
        coalesce((select p.method::text from public.payments p where p.order_id = x.id or (x.session_id is not null and p.session_id = x.session_id) order by p.paid_at desc limit 1),
                 case x.payment::text when 'cod' then 'cash' when 'card' then 'card' when 'wallet' then 'wallet' end) pm
      from public.orders x where x.branch_id = p_branch and x.status <> 'cancelled' and x.placed_at >= v_a and x.placed_at < v_b),
    prev as (select count(*) n, coalesce(sum(total), 0) s from public.orders where branch_id = p_branch and status <> 'cancelled' and placed_at >= v_pa and placed_at < v_a),
    days as (select d::date dd, coalesce((select sum(total) from o where o.lt::date = d::date), 0) sales, (select count(*) from o where o.lt::date = d::date) orders
             from generate_series(v_d0, v_today, interval '1 day') d)
    select jsonb_build_object(
      'from', v_d0, 'to', v_today, 'days', v_n,
      'sales', coalesce((select sum(total) from o), 0), 'orders', (select count(*) from o),
      'prevSales', (select s from prev), 'prevOrders', (select n from prev),
      'byDay', (select jsonb_agg(jsonb_build_object('day', dd, 'sales', sales, 'orders', orders) order by dd) from days),
      'best', (select jsonb_build_object('day', dd, 'sales', sales) from days where sales > 0 order by sales desc limit 1),
      'methods', jsonb_build_object('cash', (select count(*) from o where pm = 'cash'), 'card', (select count(*) from o where pm = 'card'), 'wallet', (select count(*) from o where pm = 'wallet')),
      'sellers', coalesce((select jsonb_agg(t order by t.sales desc) from (
          select coalesce(m.name, oi.name) "name", m.image_url image, sum(oi.quantity) sold, sum(oi.line_total) sales
          from public.order_items oi join o on o.id = oi.order_id left join public.menu_items m on m.id = oi.menu_item_id
          group by coalesce(m.name, oi.name), m.image_url order by sum(oi.line_total) desc limit 3) t), '[]'::jsonb),
      'hours', coalesce((select jsonb_agg(h order by h.orders desc, h.hour) from (
          select extract(hour from lt)::int "hour", count(*) orders from o group by 1 order by 2 desc, 1 limit 4) h), '[]'::jsonb)));
end $$;

-- ---------- analytics: the last p_weeks weeks against the same length before
create or replace function public.dash_fin_analytics(p_branch uuid, p_weeks integer default 12) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
  v_w int := least(greatest(coalesce(p_weeks, 12), 2), 26);
  v_today date := private.pk_date();
  v_d0 date := v_today - (7 * v_w - 1);
  v_p0 date := v_d0 - 7 * v_w;
  v_a timestamptz := private.pk_at(v_d0);
  v_b timestamptz := private.pk_at(v_today + 1);
  v_pa timestamptz := private.pk_at(v_p0);
begin
  return (
    with o as (
      select x.*, (x.placed_at at time zone 'Asia/Karachi') lt, coalesce(x.customer_id::text, nullif(btrim(x.customer_phone), '')) who
      from public.orders x where x.branch_id = p_branch and x.status <> 'cancelled' and x.placed_at >= v_pa and x.placed_at < v_b),
    cur as (select * from o where placed_at >= v_a),
    visits as (select coalesce(session_id::text, id::text) k, max(coalesce(guests, 1)) g from cur group by 1),
    people as (
      select who, bool_or(exists (select 1 from public.orders y where y.branch_id = p_branch and y.status <> 'cancelled'
          and coalesce(y.customer_id::text, nullif(btrim(y.customer_phone), '')) = cur.who
          and y.placed_at < cur.placed_at - interval '2 hours' and y.placed_at >= cur.placed_at - interval '30 days')) back
      from cur where who is not null group by who),
    weeks as (select i, (select coalesce(sum(total), 0) from o where lt::date >= v_d0 + 7 * i and lt::date < v_d0 + 7 * (i + 1)) now_s,
                       (select coalesce(sum(total), 0) from o where lt::date >= v_p0 + 7 * i and lt::date < v_p0 + 7 * (i + 1)) before_s
              from generate_series(0, v_w - 1) i),
    heat as (
      select extract(isodow from lt - interval '6 hours')::int dow,
        case when extract(hour from lt) between 6 and 15 then 0 when extract(hour from lt) between 16 and 18 then 1
             when extract(hour from lt) = 19 then 2 when extract(hour from lt) = 20 then 3 when extract(hour from lt) = 21 then 4 else 5 end slot,
        count(*) n
      from cur group by 1, 2)
    select jsonb_build_object(
      'from', v_d0, 'to', v_today, 'weeks', v_w,
      'sales', coalesce((select sum(total) from cur), 0),
      'prevSales', coalesce((select sum(total) from o where placed_at < v_a), 0),
      'guests', coalesce((select sum(g) from visits), 0),
      'known', (select count(*) from people), 'cameBack', (select count(*) from people where back),
      'dineIn', (select count(*) from cur where service = 'dine_in'),
      'qr', (select count(*) from cur where service = 'dine_in' and channel = 'qr_table'),
      'avgVisit', (select round(avg(extract(epoch from (closed_at - opened_at)) / 60)) from public.table_sessions
                   where branch_id = p_branch and closed_at is not null and opened_at >= v_a and closed_at - opened_at < interval '6 hours'),
      'series', (select jsonb_agg(jsonb_build_object('start', v_d0 + 7 * i, 'sales', now_s, 'before', before_s) order by i) from weeks),
      'heat', coalesce((select jsonb_agg(jsonb_build_object('dow', dow, 'slot', slot, 'orders', n)) from heat), '[]'::jsonb)));
end $$;

-- ---------- profit and loss for one month ("2026-11-01")
create or replace function private.fin_month(p_branch uuid, p_month date) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid; v_a timestamptz := private.pk_at(p_month); v_b timestamptz := private.pk_at((p_month + interval '1 month')::date);
  v_pay numeric := 0; v_s public.staff; v_slip numeric;
begin
  select restaurant_id into v_r from public.branches where id = p_branch;
  for v_s in select * from private.branch_people(p_branch) loop
    select net into v_slip from public.payslips where restaurant_id = v_r and user_id = v_s.user_id and month = p_month;
    if v_slip is null and exists (select 1 from public.staff_pay where restaurant_id = v_r and user_id = v_s.user_id) then
      v_slip := (private.pay_calc(v_r, v_s.user_id, p_month) ->> 'net')::numeric;
    end if;
    v_pay := v_pay + coalesce(v_slip, 0);
  end loop;
  return (
    with e as (select category, sum(amount) s from public.expenses where branch_id = p_branch and spent_on >= p_month and spent_on < (p_month + interval '1 month')::date group by category)
    select jsonb_build_object(
      'sales', private.branch_sales(p_branch, v_a, v_b),
      'food', coalesce((select s from e where category = 'food'), 0),
      'salaries', v_pay,
      'rent', coalesce((select s from e where category = 'rent'), 0),
      'utilities', coalesce((select s from e where category = 'utilities'), 0),
      'marketing', coalesce((select s from e where category = 'marketing'), 0),
      'repairs', coalesce((select s from e where category = 'repairs'), 0),
      'other', coalesce((select sum(s) from e where category in ('delivery', 'other')), 0)));
end $$;

create or replace function public.dash_fin_pnl(p_branch uuid, p_month date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
  v_m date := date_trunc('month', coalesce(p_month, private.pk_date()))::date;
  v_six jsonb := '[]'::jsonb; v_x jsonb; i int;
begin
  for i in reverse 5..0 loop
    v_x := private.fin_month(p_branch, (v_m - make_interval(months => i))::date);
    v_six := v_six || jsonb_build_object('month', (v_m - make_interval(months => i))::date, 'sales', v_x -> 'sales',
      'profit', (v_x ->> 'sales')::numeric - ((v_x ->> 'food')::numeric + (v_x ->> 'salaries')::numeric + (v_x ->> 'rent')::numeric + (v_x ->> 'utilities')::numeric
                 + (v_x ->> 'marketing')::numeric + (v_x ->> 'repairs')::numeric + (v_x ->> 'other')::numeric));
  end loop;
  return jsonb_build_object('month', v_m, 'now', private.fin_month(p_branch, v_m),
    'before', private.fin_month(p_branch, (v_m - interval '1 month')::date), 'six', v_six);
end $$;

-- ---------- employee report for one month
create or replace function public.dash_fin_team(p_branch uuid, p_month date default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
  v_m date := date_trunc('month', coalesce(p_month, private.pk_date()))::date;
  v_a timestamptz := private.pk_at(v_m);
  v_b timestamptz := least(now(), private.pk_at((v_m + interval '1 month')::date));
begin
  return (
    with ppl as (select * from private.branch_people(p_branch) where role <> 'owner'),
    att as (
      select a.user_id, a.clock_in,
        greatest(0, extract(epoch from (coalesce(a.clock_out, least(now(), a.clock_in + interval '16 hours')) - a.clock_in)) / 3600 - a.break_minutes / 60.0) h
      from public.staff_attendance a join ppl on ppl.user_id = a.user_id
      where a.restaurant_id = v_r and a.clock_in >= v_a and a.clock_in < v_b),
    shifts as (
      select r.user_id, r.starts_at,
        (select min(a.clock_in) from att a where a.user_id = r.user_id and a.clock_in >= r.starts_at - interval '2 hours' and a.clock_in < r.ends_at) came,
        exists (select 1 from public.staff_leave l where l.restaurant_id = v_r and l.user_id = r.user_id and l.status = 'approved'
                and (r.starts_at at time zone 'Asia/Karachi')::date between l.from_date and l.to_date) on_leave
      from public.staff_rota r join ppl on ppl.user_id = r.user_id
      where r.branch_id = p_branch and r.starts_at >= v_a and r.starts_at < v_b),
    pr as (
      select p.user_id, p.full_name, p.role,
        coalesce((select sum(h) from att where att.user_id = p.user_id), 0) hours,
        coalesce((select sum(greatest(0, h - 8)) from att where att.user_id = p.user_id), 0) over8,
        (select count(*) from shifts s where s.user_id = p.user_id and not s.on_leave) planned,
        (select count(*) from shifts s where s.user_id = p.user_id and not s.on_leave and s.came is not null) came,
        (select count(*) from shifts s where s.user_id = p.user_id and s.came > s.starts_at + interval '10 minutes') late,
        (select count(*) from shifts s where s.user_id = p.user_id and s.came is null and not s.on_leave) absent,
        (select round(avg(mr.stars), 1) from public.meal_ratings mr join public.order_items oi on oi.id = mr.order_item_id
           join public.orders o on o.id = oi.order_id where o.taken_by = p.user_id and o.branch_id = p_branch and mr.created_at >= v_a and mr.created_at < v_b) rating,
        (select count(distinct coalesce(o.session_id::text, o.id::text)) from public.orders o
           where o.taken_by = p.user_id and o.branch_id = p_branch and o.service = 'dine_in' and o.status <> 'cancelled' and o.placed_at >= v_a and o.placed_at < v_b) tables
      from ppl p)
    select jsonb_build_object('month', v_m,
      'sales', private.branch_sales(p_branch, v_a, private.pk_at((v_m + interval '1 month')::date)),
      'salaries', (private.fin_month(p_branch, v_m) ->> 'salaries')::numeric,
      'people', coalesce((select jsonb_agg(jsonb_build_object('id', user_id, 'name', full_name, 'role', role, 'hours', round(hours, 1), 'overtime', round(over8, 1),
          'planned', planned, 'came', came, 'late', late, 'absent', absent, 'rating', rating, 'tables', tables) order by hours desc, full_name) from pr), '[]'::jsonb)));
end $$;

-- ---------- products: what each dish sold and earned in the last p_days days
create or replace function public.dash_fin_products(p_branch uuid, p_days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
  v_n int := least(greatest(coalesce(p_days, 30), 1), 366);
  v_a timestamptz := private.pk_at(private.pk_date() - (v_n - 1));
begin
  return (
    select jsonb_build_object('days', v_n, 'dishes', coalesce(jsonb_agg(t order by t.sales desc), '[]'::jsonb)) from (
      select m.id, m.name, m.image_url image, m.price, c.cost, sum(oi.quantity) sold, sum(oi.line_total) sales
      from public.order_items oi
      join public.orders o on o.id = oi.order_id and o.branch_id = p_branch and o.status <> 'cancelled' and o.placed_at >= v_a
      join public.menu_items m on m.id = oi.menu_item_id
      left join public.menu_item_costs c on c.menu_item_id = m.id
      group by m.id, m.name, m.image_url, m.price, c.cost) t);
end $$;

-- What one plate of a dish costs to make. Null removes it.
create or replace function public.dash_fin_set_cost(p_item uuid, p_cost numeric) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid;
begin
  select restaurant_id into v_r from public.menu_items where id = p_item;
  if v_r is null or not private.has_role(v_r, array['owner', 'manager']::public.staff_role[]) then raise exception 'You cannot change this dish' using errcode = '42501'; end if;
  if p_cost is null then delete from public.menu_item_costs where menu_item_id = p_item; return; end if;
  if p_cost < 0 or p_cost > 1000000 then raise exception 'Type the cost in rupees'; end if;
  insert into public.menu_item_costs (menu_item_id, restaurant_id, cost, updated_by) values (p_item, v_r, round(p_cost, 2), auth.uid())
  on conflict (menu_item_id) do update set cost = excluded.cost, updated_by = excluded.updated_by, updated_at = now();
end $$;

-- ---------- who may call what
revoke all on function public.dash_expenses, public.dash_expense_save, public.dash_expense_delete, public.dash_expense_receipt,
  public.dash_fin_sales, public.dash_fin_analytics, public.dash_fin_pnl, public.dash_fin_team, public.dash_fin_products, public.dash_fin_set_cost from public, anon;
grant execute on function public.dash_expenses, public.dash_expense_save, public.dash_expense_delete, public.dash_expense_receipt,
  public.dash_fin_sales, public.dash_fin_analytics, public.dash_fin_pnl, public.dash_fin_team, public.dash_fin_products, public.dash_fin_set_cost to authenticated;
revoke all on function private.fin_boss, private.fin_month, private.branch_people, private.branch_sales, private.expense_repeat, private.expense_json from public, anon;
