import { Clock, Prohibit, Receipt, Bell } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { OrdersList } from '@/dashboard/waiter-and-cashier/components/OrdersList';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { getOrders, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';

export const metadata = { title: 'Orders' };
const FILTERS = ['all', 'open', 'dine_in', 'pickup', 'delivery'];

export default async function OrdersPage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/orders');
  const filter = FILTERS.includes(sp.filter) ? sp.filter : 'all';
  const q = String(sp.q ?? '').slice(0, 40);
  const data = await getOrders(ctx.branch.branchId, { filter, search: q, page: Number(sp.page) || 1 });
  const k = data.kpi;
  return (
    <>
      <TopBar title="Orders" sub={`${k.orders} orders today, ${k.open} still open`} search="Search order, table or guest" who={ctx.who} />
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={Bell} label="Open now" value={k.open} sub={`${k.waiting} wait for approval`} />
        <Kpi icon={Receipt} label="Sales today" value={rs(k.sales)} sub={`From ${k.orders} orders`} />
        <Kpi icon={Clock} label="Average time" value={`${k.avgMinutes || '—'} min`} sub="From order to ready" />
        <Kpi icon={Prohibit} label="Cancelled" value={k.cancelled} sub={k.lastCancelled ? `Last one: order ${k.lastCancelled}` : 'None today'} />
      </div>
      <OrdersList data={data} filter={filter} q={q} restaurant={{ name: ctx.branch.restaurant, branchLine: `${ctx.branch.branch} branch`, who: ctx.who }} />
    </>
  );
}
