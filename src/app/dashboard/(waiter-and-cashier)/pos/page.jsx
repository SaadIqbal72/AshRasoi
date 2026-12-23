import { Pos } from '@/dashboard/waiter-and-cashier/components/Pos';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { getLive, getTillMenu, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';

export const metadata = { title: 'Point of sale' };

export default async function PosPage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/pos');
  const [menu, live] = await Promise.all([getTillMenu(ctx.branch.branchId), getLive(ctx.branch.branchId)]);
  const tables = live.tables.map((t) => ({ number: t.number, sessionId: t.sessionId, seats: t.seats }));
  const start = Number(sp.table) || null;
  return (
    <>
      <TopBar title="Point of sale" sub={`${ctx.branch.restaurant}, ${ctx.branch.branch}`} search="Search the menu" who={ctx.who} />
      <Pos menu={menu} tables={tables} startTable={tables.some((t) => t.number === start) ? start : null} q={String(sp.q ?? '')} restaurant={{ name: ctx.branch.restaurant, branchLine: `${ctx.branch.branch} branch`, who: ctx.who }} />
    </>
  );
}
