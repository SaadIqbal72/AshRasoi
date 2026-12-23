-- Bell, the AI agent: what the AI insights screens of the dashboard read and change.
--   /dashboard/ai                 Overview: today's numbers, skills on or off, where guests write, latest work
--   /dashboard/ai/conversations   every chat, what Bell did in it, take over to write yourself
--   /dashboard/ai/workflow        how Bell works in n8n, its instructions, last runs
--   /dashboard/ai/ratings         meal ratings and which dishes Bell suggests
--
-- Chats are written by bell_log_turn: the website's /api/bell calls it after each answer, and n8n can call it too
-- (for WhatsApp). Staff screens read and change everything through the dash_bell_* functions below.

-- ---------- settings, one row per restaurant
create table if not exists public.bell_settings (
  restaurant_id uuid primary key references public.restaurants on delete cascade,
  paused boolean not null default false,
  instructions text not null default 'You help guests of the restaurant. Be short and friendly. Always check free tables before you promise a time. Pass allergy questions to staff.',
  languages text not null default 'Urdu and English',
  memory integer not null default 20 check (memory between 5 and 100),
  opening_line text not null default 'Assalam o alaikum, I am Bell',
  skills jsonb not null default '{"book_table": true, "plan_event": true, "share_ratings": true, "answer_menu": true, "ask_rating": true, "call_person": true}',
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users on delete set null
);

-- ---------- chats and their messages
create table if not exists public.bell_chats (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants on delete cascade,
  branch_id uuid references public.branches on delete set null,
  session_key text not null,
  channel text not null default 'website' check (channel in ('whatsapp', 'website', 'qr_menu')),
  guest_name text,
  guest_phone text,
  table_no integer,
  status text not null default 'answered' check (status in ('answered', 'waiting', 'booked', 'ordered', 'event', 'with_staff', 'rated')),
  taken_over_by uuid references auth.users on delete set null,
  last_text text,
  last_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (restaurant_id, session_key)
);
create index if not exists bell_chats_recent_idx on public.bell_chats (restaurant_id, last_at desc);

create table if not exists public.bell_messages (
  id bigint generated always as identity primary key,
  chat_id uuid not null references public.bell_chats on delete cascade,
  sender text not null check (sender in ('guest', 'bell', 'staff')),
  body text not null,
  card jsonb,
  created_at timestamptz not null default now()
);
create index if not exists bell_messages_chat_idx on public.bell_messages (chat_id, created_at);

-- what Bell did: one row per tool it used ("Checked free tables", "Booked table 2" ...)
create table if not exists public.bell_runs (
  id bigint generated always as identity primary key,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  chat_id uuid references public.bell_chats on delete cascade,
  tool text not null,
  title text not null,
  detail text,
  ms integer,
  ok boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists bell_runs_recent_idx on public.bell_runs (restaurant_id, created_at desc);

-- Bell suggests only dishes that are switched on here (and in stock)
alter table public.menu_items add column if not exists bell_suggests boolean not null default true;

alter table public.bell_settings enable row level security;
alter table public.bell_chats enable row level security;
alter table public.bell_messages enable row level security;
alter table public.bell_runs enable row level security;
-- no direct access: everything goes through the functions below

-- ---------- helpers
create or replace function private.bell_staff(p_restaurant uuid, p_roles public.staff_role[] default array['owner', 'manager', 'cashier']::public.staff_role[])
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role(p_restaurant, p_roles) then raise exception 'You cannot see Bell for this restaurant' using errcode = '42501'; end if;
end $$;

create or replace function private.bell_settings_of(p_restaurant uuid) returns public.bell_settings
language plpgsql security definer set search_path = '' as $$
declare s public.bell_settings;
begin
  select * into s from public.bell_settings where restaurant_id = p_restaurant;
  if s.restaurant_id is null then
    insert into public.bell_settings (restaurant_id) values (p_restaurant) on conflict do nothing;
    select * into s from public.bell_settings where restaurant_id = p_restaurant;
  end if;
  return s;
end $$;

create or replace function private.pk_today() returns timestamptz language sql stable set search_path = '' as $$
  select ((now() at time zone 'Asia/Karachi')::date)::timestamp at time zone 'Asia/Karachi';
$$;

create or replace function private.bell_chat_json(c public.bell_chats) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'channel', c.channel, 'name', coalesce(nullif(c.guest_name, ''), case when c.table_no is not null then 'Guest at table ' || c.table_no else 'Guest' end),
    'phone', c.guest_phone, 'table', c.table_no, 'status', c.status, 'last', c.last_text, 'lastAt', c.last_at, 'takenOver', c.taken_over_by is not null,
    'takenOverByMe', c.taken_over_by = auth.uid());
$$;

-- ---------- for the website and n8n: Bell's switches, and saving one turn of a chat
create or replace function public.bell_config(p_restaurant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('paused', s.paused, 'skills', s.skills, 'languages', s.languages, 'memory', s.memory, 'openingLine', s.opening_line, 'instructions', s.instructions,
    'notSuggested', coalesce((select jsonb_agg(m.slug) from public.menu_items m where m.restaurant_id = r.id and not m.bell_suggests), '[]'::jsonb))
  from public.restaurants r left join public.bell_settings s on s.restaurant_id = r.id where r.slug = p_restaurant;
$$;

create or replace function public.bell_log_turn(
  p_restaurant text, p_branch text, p_session text, p_channel text, p_guest_text text, p_reply text,
  p_guest_name text default null, p_guest_phone text default null, p_table integer default null,
  p_status text default null, p_runs jsonb default '[]'::jsonb, p_card jsonb default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_r uuid; v_b uuid; v_chat public.bell_chats; v_run jsonb;
begin
  if length(coalesce(p_session, '')) < 8 or length(p_session) > 80 then raise exception 'Bad session'; end if;
  select id into v_r from public.restaurants where slug = p_restaurant and is_active;
  if v_r is null then raise exception 'Restaurant not found'; end if;
  select id into v_b from public.branches where restaurant_id = v_r and slug = p_branch;
  if p_channel not in ('whatsapp', 'website', 'qr_menu') then p_channel := 'website'; end if;
  if p_status is not null and p_status not in ('answered', 'waiting', 'booked', 'ordered', 'event', 'with_staff', 'rated') then p_status := null; end if;

  insert into public.bell_chats (restaurant_id, branch_id, session_key, channel, guest_name, guest_phone, table_no)
  values (v_r, v_b, p_session, p_channel, nullif(left(btrim(coalesce(p_guest_name, '')), 80), ''), nullif(left(btrim(coalesce(p_guest_phone, '')), 20), ''), p_table)
  on conflict (restaurant_id, session_key) do update set
    guest_name = coalesce(excluded.guest_name, public.bell_chats.guest_name),
    guest_phone = coalesce(excluded.guest_phone, public.bell_chats.guest_phone),
    table_no = coalesce(excluded.table_no, public.bell_chats.table_no)
  returning * into v_chat;

  -- a chat of more than 300 messages is someone testing the limits: stop saving it
  if (select count(*) from public.bell_messages where chat_id = v_chat.id) > 300 then return v_chat.id; end if;

  if btrim(coalesce(p_guest_text, '')) <> '' then
    insert into public.bell_messages (chat_id, sender, body) values (v_chat.id, 'guest', left(p_guest_text, 1000));
  end if;
  if btrim(coalesce(p_reply, '')) <> '' then
    insert into public.bell_messages (chat_id, sender, body, card) values (v_chat.id, 'bell', left(p_reply, 2000), p_card);
  end if;
  for v_run in select * from jsonb_array_elements(case when jsonb_typeof(p_runs) = 'array' then p_runs else '[]'::jsonb end) limit 10 loop
    insert into public.bell_runs (restaurant_id, chat_id, tool, title, detail, ms, ok)
    values (v_r, v_chat.id, left(coalesce(v_run ->> 'tool', 'reply'), 40), left(coalesce(v_run ->> 'title', 'Sent a reply'), 120), left(v_run ->> 'detail', 200),
            least(greatest(coalesce((v_run ->> 'ms')::int, 0), 0), 600000), coalesce((v_run ->> 'ok')::boolean, true));
  end loop;
  update public.bell_chats set
    last_text = left(coalesce(nullif(btrim(p_reply), ''), p_guest_text), 160), last_at = now(),
    status = case when taken_over_by is not null then 'with_staff' else coalesce(p_status, case when status in ('booked', 'event', 'rated', 'ordered') then status else 'answered' end) end
  where id = v_chat.id;
  return v_chat.id;
end $$;

-- ---------- Overview
create or replace function public.dash_bell_overview(p_branch uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid; s public.bell_settings; v_today timestamptz := private.pk_today(); v_chats int; v_live uuid;
begin
  select restaurant_id into v_r from public.branches where id = p_branch;
  perform private.bell_staff(v_r);
  s := private.bell_settings_of(v_r);
  select count(*) into v_chats from public.bell_chats where restaurant_id = v_r and last_at >= v_today;
  select id into v_live from public.bell_chats where restaurant_id = v_r order by last_at desc limit 1;
  return jsonb_build_object(
    'settings', jsonb_build_object('paused', s.paused, 'skills', s.skills),
    'kpi', jsonb_build_object(
      'chats', v_chats,
      'whatsapp', (select count(*) from public.bell_chats where restaurant_id = v_r and last_at >= v_today and channel = 'whatsapp'),
      'booked', (select count(*) from public.reservations where restaurant_id = v_r and channel in ('chat_bell', 'whatsapp') and created_at >= v_today),
      'bookedTonight', (select count(*) from public.reservations where restaurant_id = v_r and channel in ('chat_bell', 'whatsapp') and created_at >= v_today and starts_at < v_today + interval '1 day 6 hours'),
      'events', (select count(*) from public.bell_chats where restaurant_id = v_r and last_at >= v_today and status = 'event'),
      'handed', (select count(*) from public.bell_chats where restaurant_id = v_r and last_at >= v_today and status = 'with_staff'),
      'replyMs', (select coalesce(round(avg(ms)), 0) from public.bell_runs where restaurant_id = v_r and created_at >= v_today - interval '7 days' and ms > 0),
      'solved', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where status <> 'with_staff') / count(*)) end from public.bell_chats where restaurant_id = v_r and last_at >= v_today - interval '7 days')),
    'skillCounts', (select jsonb_build_object(
        'book_table', count(*) filter (where tool = 'book_table'), 'plan_event', count(*) filter (where tool = 'plan_event'),
        'share_ratings', count(*) filter (where tool = 'read_ratings'), 'answer_menu', count(*) filter (where tool = 'search_menu'),
        'ask_rating', count(*) filter (where tool = 'ask_rating'), 'call_person', count(*) filter (where tool = 'alert_staff'))
      from public.bell_runs where restaurant_id = v_r and created_at >= v_today),
    'channels', (select jsonb_build_object('whatsapp', count(*) filter (where channel = 'whatsapp'), 'website', count(*) filter (where channel = 'website'), 'qr_menu', count(*) filter (where channel = 'qr_menu'))
      from public.bell_chats where restaurant_id = v_r and last_at >= v_today),
    'latest', coalesce((select jsonb_agg(x order by x ->> 'at' desc) from (
        select jsonb_build_object('at', u.created_at, 'chatId', c.id, 'guest', private.bell_chat_json(c) ->> 'name', 'channel', c.channel, 'did', u.title, 'result', c.status) x
        from public.bell_runs u join public.bell_chats c on c.id = u.chat_id
        where u.restaurant_id = v_r and u.tool not in ('reply', 'chat_model', 'guest_memory') order by u.created_at desc limit 5) t), '[]'::jsonb),
    'live', case when v_live is null then null else (select jsonb_build_object('chat', private.bell_chat_json(c),
        'messages', coalesce((select jsonb_agg(jsonb_build_object('from', m.sender, 'text', m.body, 'card', m.card) order by m.created_at) from (select * from public.bell_messages where chat_id = c.id order by created_at desc limit 4) m), '[]'::jsonb))
      from public.bell_chats c where c.id = v_live) end);
end $$;

-- ---------- Conversations
create or replace function public.dash_bell_chats(p_branch uuid, p_filter text default 'all', p_search text default '') returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid; v_today timestamptz := private.pk_today(); q text := '%' || lower(left(btrim(coalesce(p_search, '')), 40)) || '%';
begin
  select restaurant_id into v_r from public.branches where id = p_branch;
  perform private.bell_staff(v_r);
  return jsonb_build_object(
    'today', (select count(*) from public.bell_chats where restaurant_id = v_r and last_at >= v_today),
    'handling', (select count(*) from public.bell_chats where restaurant_id = v_r and last_at >= now() - interval '10 minutes' and taken_over_by is null),
    'counts', (select jsonb_build_object('all', count(*), 'bookings', count(*) filter (where status in ('booked', 'waiting')), 'events', count(*) filter (where status = 'event'),
        'ratings', count(*) filter (where status = 'rated'), 'staff', count(*) filter (where status = 'with_staff'))
      from public.bell_chats where restaurant_id = v_r and last_at >= now() - interval '7 days'),
    'chats', coalesce((select jsonb_agg(private.bell_chat_json(c) order by c.last_at desc) from (
        select * from public.bell_chats c where c.restaurant_id = v_r and c.last_at >= now() - interval '7 days'
          and (p_filter = 'all' or (p_filter = 'bookings' and c.status in ('booked', 'waiting')) or (p_filter = 'events' and c.status = 'event')
               or (p_filter = 'ratings' and c.status = 'rated') or (p_filter = 'staff' and c.status = 'with_staff'))
          and (q = '%%' or lower(coalesce(c.guest_name, '')) like q or coalesce(c.guest_phone, '') like q or lower(coalesce(c.last_text, '')) like q
               or exists (select 1 from public.bell_messages m where m.chat_id = c.id and lower(m.body) like q))
        order by c.last_at desc limit 60) c), '[]'::jsonb));
end $$;

create or replace function public.dash_bell_chat(p_chat uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare c public.bell_chats; v_digits text;
begin
  select * into c from public.bell_chats where id = p_chat;
  if c.id is null then raise exception 'Chat not found'; end if;
  perform private.bell_staff(c.restaurant_id);
  v_digits := right(regexp_replace(coalesce(c.guest_phone, ''), '\D', '', 'g'), 10);
  return jsonb_build_object(
    'chat', private.bell_chat_json(c),
    'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'from', m.sender, 'text', m.body, 'card', m.card, 'at', m.created_at) order by m.created_at) from public.bell_messages m where m.chat_id = c.id), '[]'::jsonb),
    'runs', coalesce((select jsonb_agg(jsonb_build_object('tool', u.tool, 'title', u.title, 'detail', u.detail, 'ok', u.ok, 'ms', u.ms) order by u.created_at) from public.bell_runs u where u.chat_id = c.id and u.tool not in ('chat_model', 'guest_memory')), '[]'::jsonb),
    'guest', case when length(v_digits) < 7 then null else jsonb_build_object(
      'visits', (select count(*) from public.orders o where o.restaurant_id = c.restaurant_id and right(regexp_replace(coalesce(o.customer_phone, ''), '\D', '', 'g'), 10) = v_digits)
              + (select count(*) from public.reservations v where v.restaurant_id = c.restaurant_id and v.status in ('seated', 'completed') and right(regexp_replace(v.guest_phone, '\D', '', 'g'), 10) = v_digits),
      'spent', (select coalesce(sum(o.total), 0) from public.orders o where o.restaurant_id = c.restaurant_id and o.status <> 'cancelled' and right(regexp_replace(coalesce(o.customer_phone, ''), '\D', '', 'g'), 10) = v_digits),
      'lastVisit', greatest((select max(o.placed_at) from public.orders o where o.restaurant_id = c.restaurant_id and right(regexp_replace(coalesce(o.customer_phone, ''), '\D', '', 'g'), 10) = v_digits),
                            (select max(v.starts_at) from public.reservations v where v.restaurant_id = c.restaurant_id and v.status in ('seated', 'completed') and right(regexp_replace(v.guest_phone, '\D', '', 'g'), 10) = v_digits)),
      'likes', (select i.name from public.order_items i join public.orders o on o.id = i.order_id where o.restaurant_id = c.restaurant_id and right(regexp_replace(coalesce(o.customer_phone, ''), '\D', '', 'g'), 10) = v_digits
                group by i.name order by sum(i.quantity) desc limit 1)) end);
end $$;

create or replace function public.dash_bell_take_over(p_chat uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.bell_chats;
begin
  select * into c from public.bell_chats where id = p_chat;
  if c.id is null then raise exception 'Chat not found'; end if;
  perform private.bell_staff(c.restaurant_id);
  if p_on then
    if c.taken_over_by is not null and c.taken_over_by <> auth.uid() then raise exception 'Someone else is already writing in this chat'; end if;
    update public.bell_chats set taken_over_by = auth.uid(), status = 'with_staff' where id = p_chat;
    insert into public.bell_runs (restaurant_id, chat_id, tool, title, detail) values (c.restaurant_id, c.id, 'alert_staff', 'Staff took over', null);
  else
    update public.bell_chats set taken_over_by = null where id = p_chat;
  end if;
end $$;

-- Saves what staff wrote. Sending it to WhatsApp or the website chat is n8n's job: it reads new staff messages.
create or replace function public.dash_bell_reply(p_chat uuid, p_text text) returns void
language plpgsql security definer set search_path = '' as $$
declare c public.bell_chats;
begin
  select * into c from public.bell_chats where id = p_chat;
  if c.id is null then raise exception 'Chat not found'; end if;
  perform private.bell_staff(c.restaurant_id);
  if c.taken_over_by is distinct from auth.uid() then raise exception 'Take over the chat first'; end if;
  if length(btrim(coalesce(p_text, ''))) = 0 then raise exception 'Write a message'; end if;
  insert into public.bell_messages (chat_id, sender, body) values (c.id, 'staff', left(btrim(p_text), 1000));
  update public.bell_chats set last_text = left(btrim(p_text), 160), last_at = now() where id = c.id;
end $$;

-- ---------- Workflow and settings
create or replace function public.dash_bell_workflow(p_branch uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_r uuid; s public.bell_settings; v_today timestamptz := private.pk_today();
begin
  select restaurant_id into v_r from public.branches where id = p_branch;
  perform private.bell_staff(v_r);
  s := private.bell_settings_of(v_r);
  return jsonb_build_object(
    'settings', jsonb_build_object('paused', s.paused, 'instructions', s.instructions, 'languages', s.languages, 'memory', s.memory, 'openingLine', s.opening_line, 'skills', s.skills, 'updatedAt', s.updated_at),
    'stats', (select jsonb_build_object('runs', count(*), 'worked', case when count(*) = 0 then null else round(100.0 * count(*) filter (where ok) / count(*)) end, 'avgMs', coalesce(round(avg(ms) filter (where ms > 0)), 0))
      from public.bell_runs where restaurant_id = v_r and created_at >= v_today),
    'lastRun', (select jsonb_build_object('at', u.created_at, 'guest', private.bell_chat_json(c) ->> 'name') from public.bell_runs u left join public.bell_chats c on c.id = u.chat_id where u.restaurant_id = v_r order by u.created_at desc limit 1),
    'runs', coalesce((select jsonb_agg(jsonb_build_object('title', u.title, 'ok', u.ok, 'ms', u.ms, 'at', u.created_at) order by u.created_at desc) from (select * from public.bell_runs where restaurant_id = v_r and tool not in ('chat_model', 'guest_memory', 'reply') order by created_at desc limit 6) u), '[]'::jsonb));
end $$;

create or replace function public.dash_bell_save(p_restaurant uuid, p_instructions text, p_languages text, p_memory integer, p_opening text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.bell_staff(p_restaurant, array['owner', 'manager']::public.staff_role[]);
  if length(btrim(coalesce(p_instructions, ''))) < 10 then raise exception 'Write a few lines of instructions'; end if;
  if p_memory is null or p_memory < 5 or p_memory > 100 then raise exception 'Bell remembers between 5 and 100 messages'; end if;
  perform private.bell_settings_of(p_restaurant);
  update public.bell_settings set instructions = left(btrim(p_instructions), 2000), languages = left(btrim(coalesce(p_languages, 'Urdu and English')), 60),
    memory = p_memory, opening_line = left(btrim(coalesce(p_opening, '')), 160), updated_at = now(), updated_by = auth.uid()
  where restaurant_id = p_restaurant;
end $$;

-- p_key: 'paused', or one of the skills
create or replace function public.dash_bell_switch(p_restaurant uuid, p_key text, p_on boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare s public.bell_settings;
begin
  perform private.bell_staff(p_restaurant, array['owner', 'manager']::public.staff_role[]);
  s := private.bell_settings_of(p_restaurant);
  if p_key = 'paused' then
    update public.bell_settings set paused = p_on, updated_at = now(), updated_by = auth.uid() where restaurant_id = p_restaurant;
  elsif p_key in ('book_table', 'plan_event', 'share_ratings', 'answer_menu', 'ask_rating', 'call_person') then
    update public.bell_settings set skills = skills || jsonb_build_object(p_key, p_on), updated_at = now(), updated_by = auth.uid() where restaurant_id = p_restaurant;
  else raise exception 'Unknown switch';
  end if;
  return (select jsonb_build_object('paused', paused, 'skills', skills) from public.bell_settings where restaurant_id = p_restaurant);
end $$;

-- ---------- Meal ratings
create or replace function public.dash_meal_ratings(p_branch uuid, p_days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid; v_from timestamptz; v_today timestamptz := private.pk_today();
begin
  select restaurant_id into v_r from public.branches where id = p_branch;
  perform private.bell_staff(v_r);
  v_from := now() - make_interval(days => least(greatest(coalesce(p_days, 30), 1), 365));
  return jsonb_build_object(
    'kpi', jsonb_build_object(
      'avg', (select round(avg(stars)::numeric, 1) from public.meal_ratings where restaurant_id = v_r and created_at >= v_from),
      'count', (select count(*) from public.meal_ratings where restaurant_id = v_r and created_at >= v_from),
      'dishes', (select count(distinct menu_item_id) from public.meal_ratings where restaurant_id = v_r and created_at >= v_from),
      'today', (select count(*) from public.meal_ratings where restaurant_id = v_r and created_at >= v_today),
      'paidToday', (select count(*) from public.orders where restaurant_id = v_r and placed_at >= v_today and status in ('delivered', 'served')),
      'low', (select count(*) from public.meal_ratings where restaurant_id = v_r and created_at >= v_from and stars <= 2),
      'answerRate', (select case when count(distinct o.id) = 0 then null else round(100.0 * count(distinct o.id) filter (where exists (select 1 from public.order_items i join public.meal_ratings mr on mr.order_item_id = i.id where i.order_id = o.id)) / count(distinct o.id)) end
        from public.orders o where o.restaurant_id = v_r and o.placed_at >= v_from and o.status in ('delivered', 'served'))),
    'dishes', coalesce((select jsonb_agg(d order by (d ->> 'avg')::numeric desc nulls last, (d ->> 'count')::int desc) from (
        select jsonb_build_object('id', m.id, 'name', m.name, 'price', m.price, 'image', m.image_url, 'suggests', m.bell_suggests, 'available', m.is_available,
          'avg', coalesce((select round(avg(r.stars)::numeric, 1) from public.meal_ratings r where r.menu_item_id = m.id and r.created_at >= v_from), m.rating_avg),
          'count', coalesce(nullif((select count(*) from public.meal_ratings r where r.menu_item_id = m.id and r.created_at >= v_from), 0), m.rating_count, 0),
          'say', (select r.comment from public.meal_ratings r where r.menu_item_id = m.id and nullif(btrim(r.comment), '') is not null order by r.created_at desc limit 1)) d
        from public.menu_items m where m.restaurant_id = v_r) x), '[]'::jsonb),
    'comments', coalesce((select jsonb_agg(c order by c ->> 'at' desc) from (
        select jsonb_build_object('stars', r.stars, 'text', r.comment, 'dish', m.name, 'at', r.created_at,
          'name', coalesce(nullif(o.customer_name, ''), case when o.table_no is not null then 'Guest at table ' || o.table_no else 'Guest' end)) c
        from public.meal_ratings r join public.menu_items m on m.id = r.menu_item_id
        join public.order_items i on i.id = r.order_item_id join public.orders o on o.id = i.order_id
        where r.restaurant_id = v_r and nullif(btrim(r.comment), '') is not null order by r.created_at desc limit 3) z), '[]'::jsonb));
end $$;

create or replace function public.dash_bell_suggest(p_item uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_r uuid;
begin
  select restaurant_id into v_r from public.menu_items where id = p_item;
  if v_r is null then raise exception 'Dish not found'; end if;
  perform private.bell_staff(v_r, array['owner', 'manager']::public.staff_role[]);
  update public.menu_items set bell_suggests = p_on where id = p_item;
end $$;

revoke all on function public.bell_config, public.bell_log_turn, public.dash_bell_overview, public.dash_bell_chats, public.dash_bell_chat,
  public.dash_bell_take_over, public.dash_bell_reply, public.dash_bell_workflow, public.dash_bell_save, public.dash_bell_switch,
  public.dash_meal_ratings, public.dash_bell_suggest from public;
grant execute on function public.bell_config, public.bell_log_turn to anon, authenticated;
grant execute on function public.dash_bell_overview, public.dash_bell_chats, public.dash_bell_chat, public.dash_bell_take_over, public.dash_bell_reply,
  public.dash_bell_workflow, public.dash_bell_save, public.dash_bell_switch, public.dash_meal_ratings, public.dash_bell_suggest to authenticated;
