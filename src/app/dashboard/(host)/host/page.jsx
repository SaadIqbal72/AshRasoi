import { CalendarCheck, Clock, HourglassMedium, Table } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { getLive, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { pkLongDay, pkTime } from '@/dashboard/lib/when';
import { HostStand } from '@/dashboard/host/components/HostStand';
import { getHost } from '@/dashboard/host/lib/data';

export const metadata = { title: 'Host stand' };

/** Host stand: who is coming tonight, who is waiting, which tables are free. Refreshes by itself. */
export default async function HostPage() {
  const ctx = await staffContext('/dashboard/host');
  const [host, live] = await Promise.all([getHost(ctx.branch.branchId), getLive(ctx.branch.branchId)]);
  const now = Date.now();
  const active = host.reservations.filter((r) => !['cancelled', 'no_show'].includes(r.status));
  const covers = active.reduce((x, r) => x + r.party, 0);
  const next = host.reservations.filter((r) => ['pending', 'confirmed'].includes(r.status) && new Date(r.startsAt).getTime() - now < 60 * 60_000);
  const waiting = host.waitlist.filter((w) => ['waiting', 'called'].includes(w.status));
  const longest = waiting.length ? Math.max(...waiting.map((w) => Math.round((now - new Date(w.addedAt).getTime()) / 60_000))) : 0;
  const tables = live.tables.map(({ number, seats, area, floor, sessionId, billAsked }) => ({ number, seats, area, floor, sessionId, billAsked }));
  const free = tables.filter((t) => !t.sessionId).length;
  return (
    <>
      <TopBar title="Host stand" sub={`${ctx.branch.branch} branch, ${pkLongDay(now)}`} who={ctx.who} newOrder={false} />
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={CalendarCheck} label="Bookings tonight" value={active.length} sub={`${covers} guests in all`} />
        <Kpi icon={Clock} label="Due in the next hour" value={next.length} sub={next[0] ? `Next: ${next[0].name}, ${pkTime(next[0].startsAt)}` : 'Nobody due'} />
        <Kpi icon={HourglassMedium} label="Waiting now" value={waiting.length} sub={waiting.length ? `Longest wait ${longest} min` : 'Nobody waiting'} />
        <Kpi icon={Table} label="Tables free" value={`${free} of ${tables.length}`} sub={`${tables.length - free} with guests`} />
      </div>
      <HostStand host={host} tables={tables} />
    </>
  );
}
