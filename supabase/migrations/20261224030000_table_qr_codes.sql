-- Tables and QR in the dashboard: every table of a branch with its QR code, floor by floor.
-- The token is the secret in the QR link, so only owners and managers may read it.

create or replace function public.dash_table_qr(p_branch uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_r uuid := private.fin_boss(p_branch);
begin
  return jsonb_build_object(
    'branch', (select b.name from public.branches b where b.id = p_branch),
    'floors', (select coalesce(jsonb_agg(x order by x.level nulls last, x.name), '[]'::jsonb) from (
      select f.id, f.level, f.name, f.description,
        (select coalesce(jsonb_agg(jsonb_build_object('number', t.number, 'seats', t.seats, 'area', t.area, 'token', t.qr_token, 'active', t.is_active) order by t.number), '[]'::jsonb)
           from public.dining_tables t where t.branch_id = p_branch and t.floor_id = f.id) tables
      from public.floors f where f.branch_id = p_branch
      union all
      select null, null, 'No floor set', 'Tables not placed on a floor yet',
        jsonb_agg(jsonb_build_object('number', t.number, 'seats', t.seats, 'area', t.area, 'token', t.qr_token, 'active', t.is_active) order by t.number)
      from public.dining_tables t where t.branch_id = p_branch and t.floor_id is null
      having count(*) > 0) x)
  );
end $$;

revoke all on function public.dash_table_qr from public, anon;
grant execute on function public.dash_table_qr to authenticated;
