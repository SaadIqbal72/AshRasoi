import { CheckCircle, CookingPot, Timer, Warning } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { getLive, getServed, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { KitchenBoard } from '@/dashboard/kitchen/components/KitchenBoard';
import { matches, onLine } from '@/dashboard/kitchen/lib/kitchen';

export const metadata = { title: 'Kitchen' };

/** Kitchen display: every ticket in four lanes (to start, cooking, ready, served). Refreshes by itself. */
export default async function KitchenPage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/kitchen');
  const [live, served] = await Promise.all([getLive(ctx.branch.branchId), getServed(ctx.branch.branchId).catch(() => [])]);
  const q = String(sp.q ?? '').slice(0, 40);
  // tickets on the line, then the ones that already went out (for the Served lane)
  const orders = [...live.orders.filter(onLine), ...served].filter((o) => matches(o, q));
  const all = live.orders.filter(onLine);
  // Late is worked out on the server too, so the number on top matches the red tickets.
  const now = Date.now();
  const late = all.filter((o) => ['accepted', 'cooking'].includes(o.status) && new Date(o.events?.accepted?.at ?? o.placedAt).getTime() + (Number(o.minutes) || 15) * 60_000 < now).length;
  const count = (s) => all.filter((o) => s.includes(o.status)).length;
  return (
    <>
      <TopBar title="Kitchen" sub={`${ctx.branch.branch} branch, ${all.length} ${all.length === 1 ? 'ticket' : 'tickets'} on the line`} search="Find table or order" who={ctx.who} newOrder={false} />
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={CookingPot} label="Cooking now" value={count(['cooking'])} sub={`${count(['new', 'accepted'])} waiting to start`} />
        <Kpi icon={Warning} label="Running late" value={late} sub={late ? 'Shown in red below' : 'Everything on time'} />
        <Kpi icon={CheckCircle} label="Ready to go out" value={count(['ready'])} sub="Waiting for a waiter or rider" />
        <Kpi icon={Timer} label="Kitchen average" value={`${live.kpi.kitchenMinutes || '—'} min`} sub="From accepted to ready, today" />
      </div>
      <KitchenBoard orders={orders} q={q} />
    </>
  );
}
