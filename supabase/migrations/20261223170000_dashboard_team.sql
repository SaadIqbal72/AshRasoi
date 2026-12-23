-- Team screen in the dashboard (/dashboard/team): owners and managers add the people who work with them.
-- A person first makes an account on Create account (they pick the role they want; that alone gives no access).
-- Here the owner types their email and gives them a role, so the dashboard opens for them.
--
-- Rules:
--  * Owners can add, change and remove anyone except themselves, and can make other owners.
--  * Managers can add, change and remove cashiers, waiters, chefs and riders only, in their own branch.
--  * Nobody can remove or demote themselves here, so a restaurant never loses its last owner.

-- ---------- who is on the team, and the branches to choose from
create or replace function public.dash_team(p_restaurant uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_me public.staff;
begin
  select * into v_me from public.staff where user_id = auth.uid() and restaurant_id = p_restaurant;
  if v_me.role is null or v_me.role not in ('owner', 'manager') then
    raise exception 'Only owners and managers can see the team' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'myRole', v_me.role,
    'myBranch', v_me.branch_id,
    'branches', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'name', b.name) order by b.sort, b.name)
      from public.branches b where b.restaurant_id = p_restaurant), '[]'::jsonb),
    'members', coalesce((select jsonb_agg(jsonb_build_object(
        'userId', s.user_id, 'name', s.full_name, 'email', u.email, 'phone', s.phone, 'role', s.role,
        'branchId', s.branch_id, 'branch', b.name, 'station', s.station, 'addedAt', s.created_at,
        'hasPin', exists (select 1 from private.staff_pins p where p.user_id = s.user_id and p.restaurant_id = s.restaurant_id),
        'isMe', s.user_id = auth.uid())
      order by case s.role when 'owner' then 1 when 'manager' then 2 when 'cashier' then 3 when 'waiter' then 4 when 'chef' then 5 else 6 end, s.full_name)
      from public.staff s join auth.users u on u.id = s.user_id left join public.branches b on b.id = s.branch_id
      where s.restaurant_id = p_restaurant), '[]'::jsonb));
end $$;

-- ---------- add someone, or change their role, branch or station
create or replace function public.dash_add_member(p_restaurant uuid, p_email text, p_role public.staff_role, p_branch uuid default null, p_station text default null)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_me public.staff; v_user auth.users; v_old public.staff; v_name text; v_phone text;
begin
  select * into v_me from public.staff where user_id = auth.uid() and restaurant_id = p_restaurant;
  if v_me.role is null or v_me.role not in ('owner', 'manager') then
    raise exception 'Only owners and managers can add people' using errcode = '42501';
  end if;
  if v_me.role = 'manager' and p_role in ('owner', 'manager') then
    raise exception 'Only an owner can add owners and managers' using errcode = '42501';
  end if;
  if p_branch is not null and not exists (select 1 from public.branches where id = p_branch and restaurant_id = p_restaurant) then
    raise exception 'Pick a branch of this restaurant';
  end if;
  -- a manager of one branch works only in that branch
  if v_me.role = 'manager' and v_me.branch_id is not null then p_branch := v_me.branch_id; end if;
  if p_role = 'owner' then p_branch := null; end if;

  select * into v_user from auth.users where lower(email) = lower(btrim(coalesce(p_email, ''))) and deleted_at is null limit 1;
  if v_user.id is null then
    raise exception 'No account uses this email yet. Ask them to create one on the Create account page, then add them here.';
  end if;
  if v_user.id = auth.uid() then raise exception 'You are already on the team. Ask another owner to change your role.'; end if;

  select * into v_old from public.staff where user_id = v_user.id and restaurant_id = p_restaurant;
  if v_old.role in ('owner', 'manager') and v_me.role <> 'owner' then
    raise exception 'Only an owner can change an owner or a manager' using errcode = '42501';
  end if;
  if v_me.role = 'manager' and v_old.user_id is not null and v_me.branch_id is not null and v_old.branch_id is distinct from v_me.branch_id then
    raise exception 'This person works in another branch. Ask the owner.' using errcode = '42501';
  end if;

  v_name := coalesce(nullif(btrim((select full_name from public.profiles where id = v_user.id)), ''),
                     nullif(btrim(v_user.raw_user_meta_data ->> 'full_name'), ''), split_part(v_user.email, '@', 1));
  v_phone := nullif(btrim(coalesce(v_user.raw_user_meta_data ->> 'phone', '')), '');

  insert into public.staff (user_id, restaurant_id, branch_id, role, full_name, phone, station)
  values (v_user.id, p_restaurant, p_branch, p_role, left(v_name, 80), left(v_phone, 20), nullif(left(btrim(coalesce(p_station, '')), 40), ''))
  on conflict (user_id, restaurant_id) do update
    set role = excluded.role, branch_id = excluded.branch_id, station = excluded.station;

  return jsonb_build_object('userId', v_user.id, 'name', v_name, 'role', p_role, 'isNew', v_old.user_id is null);
end $$;

-- ---------- take someone off the team (their account stays, the dashboard closes for them)
create or replace function public.dash_remove_member(p_restaurant uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_me public.staff; v_old public.staff;
begin
  select * into v_me from public.staff where user_id = auth.uid() and restaurant_id = p_restaurant;
  if v_me.role is null or v_me.role not in ('owner', 'manager') then
    raise exception 'Only owners and managers can remove people' using errcode = '42501';
  end if;
  if p_user = auth.uid() then raise exception 'You cannot remove yourself'; end if;
  select * into v_old from public.staff where user_id = p_user and restaurant_id = p_restaurant;
  if v_old.user_id is null then return; end if;
  if v_old.role in ('owner', 'manager') and v_me.role <> 'owner' then
    raise exception 'Only an owner can remove an owner or a manager' using errcode = '42501';
  end if;
  if v_me.role = 'manager' and v_me.branch_id is not null and v_old.branch_id is distinct from v_me.branch_id then
    raise exception 'This person works in another branch. Ask the owner.' using errcode = '42501';
  end if;
  delete from private.staff_pins where user_id = p_user and restaurant_id = p_restaurant;
  delete from public.staff where user_id = p_user and restaurant_id = p_restaurant;
end $$;

revoke all on function public.dash_team, public.dash_add_member, public.dash_remove_member from public, anon;
grant execute on function public.dash_team, public.dash_add_member, public.dash_remove_member to authenticated;
