-- Edit a person on the team: name, phone, role, branch and station, picked by their user id.
-- Same rules as dash_add_member: owners change anyone but themselves, managers only the floor and kitchen roles in their branch.
create or replace function public.dash_edit_member(
  p_restaurant uuid, p_user uuid, p_name text, p_phone text,
  p_role public.staff_role, p_branch uuid default null, p_station text default null)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare v_me public.staff; v_old public.staff; v_name text; v_phone text;
begin
  select * into v_me from public.staff where user_id = auth.uid() and restaurant_id = p_restaurant;
  if v_me.role is null or v_me.role not in ('owner', 'manager') then
    raise exception 'Only owners and managers can change people' using errcode = '42501';
  end if;
  if p_user = auth.uid() then raise exception 'Change your own details on your profile. Ask another owner to change your role.'; end if;

  select * into v_old from public.staff where user_id = p_user and restaurant_id = p_restaurant;
  if v_old.user_id is null then raise exception 'This person is not on the team any more'; end if;
  if v_me.role <> 'owner' and (v_old.role in ('owner', 'manager') or p_role in ('owner', 'manager')) then
    raise exception 'Only an owner can change owners and managers' using errcode = '42501';
  end if;
  if v_me.role = 'manager' and v_me.branch_id is not null and v_old.branch_id is distinct from v_me.branch_id then
    raise exception 'This person works in another branch. Ask the owner.' using errcode = '42501';
  end if;
  if p_branch is not null and not exists (select 1 from public.branches where id = p_branch and restaurant_id = p_restaurant) then
    raise exception 'Pick a branch of this restaurant';
  end if;
  if v_me.role = 'manager' and v_me.branch_id is not null then p_branch := v_me.branch_id; end if;
  if p_role = 'owner' then p_branch := null; end if;

  v_name := left(btrim(coalesce(p_name, '')), 80);
  if length(v_name) < 2 then raise exception 'Write their name'; end if;
  v_phone := nullif(left(btrim(coalesce(p_phone, '')), 20), '');
  if v_phone is not null and v_phone !~ '^[0-9+() -]{7,20}$' then raise exception 'Write the phone number with digits only, like 0300 1234567'; end if;

  update public.staff
     set full_name = v_name, phone = v_phone, role = p_role, branch_id = p_branch,
         station = nullif(left(btrim(coalesce(p_station, '')), 40), '')
   where user_id = p_user and restaurant_id = p_restaurant;

  return jsonb_build_object('userId', p_user, 'name', v_name, 'role', p_role);
end $$;

revoke all on function public.dash_edit_member(uuid, uuid, text, text, public.staff_role, uuid, text) from public, anon;
grant execute on function public.dash_edit_member(uuid, uuid, text, text, public.staff_role, uuid, text) to authenticated;
