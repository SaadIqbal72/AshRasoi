-- Kitchen screens. Tickets use dash_live and dash_set_status (chefs may already change orders).
-- New here: mark a dish sold out, or back on, from the kitchen. Menu items belong to the restaurant,
-- so this applies to every branch. The till (dash_pos_order) and the guest menus already refuse dishes that are not available.

create or replace function public.dash_set_available(p_item uuid, p_available boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare m public.menu_items;
begin
  select * into m from public.menu_items where id = p_item for update;
  if m.id is null or not private.has_role(m.restaurant_id, array['owner', 'manager', 'chef']::public.staff_role[]) then
    raise exception 'You cannot change this dish' using errcode = '42501';
  end if;
  update public.menu_items set is_available = coalesce(p_available, true) where id = p_item returning * into m;
  return jsonb_build_object('id', m.id, 'available', m.is_available);
end $$;

revoke all on function public.dash_set_available(uuid, boolean) from public, anon;
grant execute on function public.dash_set_available(uuid, boolean) to authenticated;
