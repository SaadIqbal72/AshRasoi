import { LiveFloor } from '@/dashboard/waiter-and-cashier/components/LiveFloor';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { getLive, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';

export const metadata = { title: 'Live tables' };

export default async function LiveTablesPage() {
  const ctx = await staffContext('/dashboard/live-tables');
  const live = await getLive(ctx.branch.branchId);
  const inUse = live.tables.filter((t) => t.sessionId).length;
  const now = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });
  return (
    <>
      <TopBar title="Live tables" sub={`${inUse} of ${live.tables.length} tables in use, ${now}`} search="Search table or guest" who={ctx.who} />
      <LiveFloor live={live} restaurant={{ name: ctx.branch.restaurant, branchLine: `${ctx.branch.branch} branch`, who: ctx.who }} />
    </>
  );
}
