-- Website text the owner edits from the dashboard (/dashboard/website).
-- About, Events and Gallery wording lives in site_content, one row per restaurant, one key per page.
-- Home slides already live in hero_slides; dash_save_slide changes their wording and whether they show.
-- Anything left empty on a page keeps the wording written in the code, so nothing changes until someone edits it.

create table if not exists public.site_content (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
alter table public.site_content enable row level security;
-- no policies: read through get_site_content / dash_site_content, write through dash_save_site_content

-- ---------- the website reads it (anyone)
create or replace function public.get_site_content(p_restaurant text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select c.data from public.site_content c join public.restaurants r on r.id = c.restaurant_id
                   where r.slug = p_restaurant and r.is_active), '{}'::jsonb);
$$;

-- ---------- the dashboard reads it, with every slide (also hidden ones)
create or replace function public.dash_site_content(p_restaurant uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.has_role(p_restaurant, array['owner', 'manager']::public.staff_role[]) then
    raise exception 'Only owners and managers can edit the website' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'content', coalesce((select data from public.site_content where restaurant_id = p_restaurant), '{}'::jsonb),
    'updatedAt', (select updated_at from public.site_content where restaurant_id = p_restaurant),
    'slides', coalesce((select jsonb_agg(jsonb_build_object(
        'id', h.id, 'tab', h.tab, 'eyebrow', h.eyebrow, 'title', h.title, 'titleItalic', h.title_italic, 'text', h.body,
        'primaryLabel', h.primary_label, 'secondaryLabel', h.secondary_label, 'image', h.image_url, 'published', h.is_published)
      order by h.sort) from public.hero_slides h where h.restaurant_id = p_restaurant), '[]'::jsonb));
end $$;

-- ---------- save one page's wording: about, events or gallery
create or replace function public.dash_save_site_content(p_restaurant uuid, p_page text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role(p_restaurant, array['owner', 'manager']::public.staff_role[]) then
    raise exception 'Only owners and managers can edit the website' using errcode = '42501';
  end if;
  if p_page not in ('about', 'events', 'gallery') then raise exception 'Pick a page to save'; end if;
  if jsonb_typeof(p_data) <> 'object' then raise exception 'Nothing to save'; end if;
  if pg_column_size(p_data) > 32000 then raise exception 'That is too much text for one page'; end if;

  insert into public.site_content (restaurant_id, data, updated_at, updated_by)
  values (p_restaurant, jsonb_build_object(p_page, p_data), now(), auth.uid())
  on conflict (restaurant_id) do update
    set data = public.site_content.data || jsonb_build_object(p_page, p_data), updated_at = now(), updated_by = auth.uid();
  return jsonb_build_object('page', p_page, 'savedAt', now());
end $$;

-- ---------- change a home slide's wording, or hide it
create or replace function public.dash_save_slide(p_restaurant uuid, p_slide uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_title text := left(btrim(coalesce(p ->> 'title', '')), 60);
begin
  if not private.has_role(p_restaurant, array['owner', 'manager']::public.staff_role[]) then
    raise exception 'Only owners and managers can edit the website' using errcode = '42501';
  end if;
  if v_title = '' then raise exception 'A slide needs a title'; end if;
  if coalesce((p ->> 'published')::boolean, true) = false
     and not exists (select 1 from public.hero_slides where restaurant_id = p_restaurant and is_published and id <> p_slide) then
    raise exception 'Keep at least one slide showing';
  end if;

  update public.hero_slides set
    tab = coalesce(nullif(left(btrim(coalesce(p ->> 'tab', '')), 30), ''), tab),
    eyebrow = left(btrim(coalesce(p ->> 'eyebrow', '')), 60),
    title = v_title,
    title_italic = left(btrim(coalesce(p ->> 'titleItalic', '')), 60),
    body = left(btrim(coalesce(p ->> 'text', '')), 240),
    primary_label = coalesce(nullif(left(btrim(coalesce(p ->> 'primaryLabel', '')), 30), ''), primary_label),
    secondary_label = nullif(left(btrim(coalesce(p ->> 'secondaryLabel', '')), 30), ''),
    is_published = coalesce((p ->> 'published')::boolean, is_published)
  where id = p_slide and restaurant_id = p_restaurant;
  if not found then raise exception 'That slide is not on this website'; end if;
  return jsonb_build_object('id', p_slide);
end $$;

revoke all on function public.get_site_content(text) from public;
grant execute on function public.get_site_content(text) to anon, authenticated;
revoke all on function public.dash_site_content(uuid), public.dash_save_site_content(uuid, text, jsonb), public.dash_save_slide(uuid, uuid, jsonb) from public, anon;
grant execute on function public.dash_site_content(uuid), public.dash_save_site_content(uuid, text, jsonb), public.dash_save_slide(uuid, uuid, jsonb) to authenticated;
