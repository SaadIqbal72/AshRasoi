import { Bell, CookingPot, Receipt, Table } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { OrderBoard } from '@/dashboard/waiter-and-cashier/components/OrderBoard';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { getLive, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';

export const metadata = { title: 'Live table orders' };

export default async function LiveOrdersPage() {
  const ctx = await staffContext('/dashboard/live-tables/orders');
  const live = await getLive(ctx.branch.branchId);
  const inUse = live.tables.filter((t) => t.sessionId).length;
  const day = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Karachi' });
  const avg = live.kpi.orders ? Math.round(live.kpi.sales / live.kpi.orders) : 0;
  return (
    <>
      <TopBar title="Live table orders" sub={`${ctx.branch.branch} branch, ${day}`} search="Search table or order" who={ctx.who} />
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={Table} label="Tables in use" value={`${inUse} of ${live.tables.length}`} sub={`${live.tables.length - inUse} free right now`} />
        <Kpi icon={Receipt} label="Sales today" value={rs(live.kpi.sales)} sub={`${rs(avg)} average order`} />
        <Kpi icon={Bell} label="Orders today" value={live.kpi.orders} sub={`${live.kpi.byQr} placed by QR code`} />
        <Kpi icon={CookingPot} label="Kitchen average" value={`${live.kpi.kitchenMinutes || '—'} min`} sub="From accepted to ready" />
      </div>
      <OrderBoard live={live} restaurant={{ name: ctx.branch.restaurant, branchLine: `${ctx.branch.branch} branch`, who: ctx.who }} />
    </>
  );
}
