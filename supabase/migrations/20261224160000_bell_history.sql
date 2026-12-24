-- Bell's memory: the messages of one chat, so the agent remembers the conversation and the website shows it again after a refresh.
-- The website keeps the chat's session key in an httpOnly cookie (a random id), so only that browser can ask for it.
-- Each message also has its cards (buttons, tables), saved by the website as {type: 'replies', cards: [...]}, so they show again after a refresh.
-- Returns the last p_limit messages (capped by the "memory" setting on the Workflow screen), oldest first.
create or replace function public.bell_history(p_restaurant text, p_session text, p_limit integer default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid; v_chat uuid; v_memory int;
begin
  if length(coalesce(p_session, '')) < 20 or length(p_session) > 80 then return '[]'::jsonb; end if;
  select r.id, coalesce(s.memory, 20) into v_r, v_memory
    from public.restaurants r left join public.bell_settings s on s.restaurant_id = r.id
   where r.slug = p_restaurant and r.is_active;
  if v_r is null then return '[]'::jsonb; end if;
  select id into v_chat from public.bell_chats where restaurant_id = v_r and session_key = p_session;
  if v_chat is null then return '[]'::jsonb; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('from', m.sender, 'text', m.body, 'cards', case when m.card ->> 'type' = 'replies' then m.card -> 'cards' end, 'at', m.created_at) order by m.created_at, m.id)
      from (select * from public.bell_messages where chat_id = v_chat
             order by created_at desc, id desc limit least(greatest(coalesce(p_limit, v_memory), 1), 100)) m
  ), '[]'::jsonb);
end $$;

revoke all on function public.bell_history(text, text, integer) from public;
grant execute on function public.bell_history(text, text, integer) to anon, authenticated;
