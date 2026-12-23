import { Clock, HourglassMedium, SignIn, Umbrella } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { addDays, fromPk, isDate, pkDate, pkLongDay } from '@/dashboard/lib/when';
import { Attendance } from '@/dashboard/team/components/Attendance';
import { getAttendance } from '@/dashboard/team/lib/data';
import { hm, weekStart, worked } from '@/dashboard/team/lib/team';

export const metadata = { title: 'Attendance' };

/** Clock in and out with a PIN, who is in now, and the time sheet for a week (owners and managers). */
export default async function AttendancePage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/attendance');
  const thisWeek = weekStart(pkDate());
  const week = isDate(sp.week) ? weekStart(sp.week) : thisWeek;
  const d = await getAttendance(ctx.branch.branchId, fromPk(week), fromPk(addDays(week, 7)));
  const now = Date.now();
  const inNow = new Set(d.open.map((e) => e.userId));
  const cameToday = new Set(d.today.map((e) => e.userId));
  const away = new Set(d.leave.map((l) => l.userId));
  const late = d.shifts.filter((s) => new Date(s.startsAt).getTime() + 10 * 60_000 < now && new Date(s.endsAt).getTime() > now && !cameToday.has(s.userId) && !inNow.has(s.userId) && !away.has(s.userId));
  const minutes = d.entries.reduce((x, e) => x + worked(e, now), 0);
  return (
    <>
      <TopBar title="Attendance" sub={`${ctx.branch.branch} branch, ${pkLongDay(now)}`} who={ctx.who} newOrder={false} />
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={SignIn} label="In now" value={`${d.open.length} of ${d.staff.length}`} sub={d.open.length ? d.open.map((e) => e.name.split(' ')[0]).slice(0, 4).join(', ') : 'Nobody clocked in'} />
        <Kpi icon={HourglassMedium} label="Late today" value={late.length} sub={late.length ? late.map((s) => s.name.split(' ')[0]).join(', ') : 'Nobody late'} />
        <Kpi icon={Clock} label={week === thisWeek ? 'Hours this week' : 'Hours that week'} value={d.boss ? hm(minutes) : '—'} sub={d.boss ? `${d.entries.length} times on the sheet` : 'Owners and managers see this'} />
        <Kpi icon={Umbrella} label="On leave today" value={d.leave.length} sub={d.leave.length ? d.leave.map((l) => l.name.split(' ')[0]).join(', ') : 'Everyone is working'} />
      </div>
      <Attendance d={d} week={week} thisWeek={thisWeek} lateIds={late.map((s) => s.userId)} />
    </>
  );
}
