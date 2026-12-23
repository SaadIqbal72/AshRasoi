import { CalendarBlank, Clock, Envelope, Umbrella } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { addDays, fromPk, isDate, pkDate, pkDay } from '@/dashboard/lib/when';
import { Shifts } from '@/dashboard/team/components/Shifts';
import { getRota } from '@/dashboard/team/lib/data';
import { hm, weekStart } from '@/dashboard/team/lib/team';

export const metadata = { title: 'Shifts and leave' };

/** The week's shifts, person by day, and leave: ask, approve, decline. A week starts on Monday. */
export default async function ShiftsPage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/shifts');
  const thisWeek = weekStart(pkDate());
  const week = isDate(sp.week) ? weekStart(sp.week) : thisWeek;
  const d = await getRota(ctx.branch.branchId, fromPk(week), fromPk(addDays(week, 7)));
  const today = pkDate();
  const minutes = d.shifts.reduce((x, s) => x + (new Date(s.endsAt).getTime() - new Date(s.startsAt).getTime()) / 60_000, 0);
  const onToday = new Set(d.shifts.filter((s) => pkDate(s.startsAt) === today).map((s) => s.userId));
  const away = new Set(d.leave.filter((l) => l.status === 'approved').map((l) => l.userId));
  return (
    <>
      <TopBar title="Shifts and leave" sub={`${ctx.branch.branch} branch, week of ${pkDay(`${week}T12:00:00+05:00`)}`} who={ctx.who} newOrder={false} />
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={CalendarBlank} label="Shifts this week" value={d.shifts.length} sub={`${hm(minutes)} planned`} />
        <Kpi icon={Clock} label="On shift today" value={onToday.size} sub={week === thisWeek ? `${d.staff.length - onToday.size} off today` : 'Today is another week'} />
        <Kpi icon={Envelope} label="Leave to decide" value={d.requests.length} sub={d.requests.length ? `${d.requests[0].name}, ${d.requests[0].days} ${d.requests[0].days === 1 ? 'day' : 'days'}` : 'Nothing waiting'} />
        <Kpi icon={Umbrella} label="Away this week" value={away.size} sub={away.size ? d.leave.filter((l) => l.status === 'approved').map((l) => l.name.split(' ')[0]).filter((x, i, a) => a.indexOf(x) === i).join(', ') : 'Nobody on leave'} />
      </div>
      <Shifts d={d} week={week} thisWeek={thisWeek} today={today} />
    </>
  );
}
