-- Kitchen display, fourth lane "Served": today's orders that have left the pass (served, picked up, with the rider, delivered),
-- newest first. Any staff of the branch may see it, as with dash_live.
create or replace function public.dash_kitchen_served(p_branch uuid, p_limit int default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare v_r uuid := private.branch_restaurant(p_branch);
        v_day timestamptz := date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi';
begin
  return (select coalesce(jsonb_agg(private.order_json(x.o) order by x.out_at desc), '[]')
    from (select o, coalesce((select max(e.at) from public.order_events e where e.order_id = o.id and e.status in ('served', 'on_the_way', 'delivered')), o.placed_at) out_at
            from public.orders o
           where o.branch_id = p_branch and o.placed_at >= v_day and o.status in ('served', 'on_the_way', 'delivered')
           order by out_at desc
           limit least(greatest(coalesce(p_limit, 30), 1), 100)) x);
end $$;

revoke all on function public.dash_kitchen_served(uuid, int) from public, anon;
grant execute on function public.dash_kitchen_served(uuid, int) to authenticated;
