import { Clock, Fingerprint, Timer, Wallet } from '@phosphor-icons/react/dist/ssr';
import { Star } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { roleName } from '@/dashboard/lib/roles';
import { Export, Period } from '@/dashboard/finance/components/Bar';
import { BarList, Columns } from '@/dashboard/finance/components/charts';
import { Nothing, SampleNote } from '@/dashboard/finance/components/Gate';
import { getTeamReport } from '@/dashboard/finance/lib/data';
import { monthName, monthParam, monthYear, monthsBack, thisMonth } from '@/dashboard/finance/lib/dates';
import { TEAMS, TEAM_OF } from '@/dashboard/finance/lib/options';
import { card } from '@/dashboard/finance/lib/styles';


const initials = (n) => String(n ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';
const Face = ({ name, size = 'size-9' }) => <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-[#fdecea] text-xs font-bold text-[#b82118]`}>{initials(name)}</span>;
const h = (n) => `${Math.round(n).toLocaleString('en-PK')} h`;

/** The screen itself, given who is signed in (ctx) and the address bar (sp). The page checks access first. */
export async function EmployeeReportScreen({ ctx, sp }) {
  const month = monthParam(sp.month), now = thisMonth();
  const d = await getTeamReport(ctx.branch.branchId, month);
  const ppl = d.people;
  const hours = ppl.reduce((s, p) => s + p.hours, 0), planned = ppl.reduce((s, p) => s + p.planned, 0), came = ppl.reduce((s, p) => s + p.came, 0);
  const over = ppl.reduce((s, p) => s + p.overtime, 0);
  const byTeam = Object.fromEntries(TEAMS.map((t) => [t, { hours: 0, over: 0 }]));
  ppl.forEach((p) => { const t = byTeam[TEAM_OF[p.role] ?? 'Front desk']; t.hours += p.hours; t.over += p.overtime; });
  const most = TEAMS.reduce((a, b) => (byTeam[b].over > byTeam[a].over ? b : a), TEAMS[0]);
  const peak = Math.max(...TEAMS.map((t) => byTeam[t].hours));
  const waiters = ppl.filter((p) => p.role === 'waiter' && p.tables > 0).sort((a, b) => b.tables - a.tables).slice(0, 6);
  return (
    <>
      <TopBar title="Employee report" sub={month === now ? `${monthName(month)} so far` : monthYear(month)} who={ctx.who} newOrder={false}>
        <Period label={monthName(month)} options={Array.from({ length: 12 }, (_, i) => { const m = monthsBack(now, i); return [`/dashboard/reports/employees?month=${m.slice(0, 7)}`, monthYear(m), m === month]; })} />
        <Export name={`employees-${month.slice(0, 7)}`} rows={[['Name', 'Role', 'Hours', 'Overtime', 'Shifts planned', 'Came', 'Late days', 'Absent', 'Guest rating', 'Tables served'], ...ppl.map((p) => [p.name, roleName(p.role), p.hours, p.overtime, p.planned, p.came, p.late, p.absent, p.rating ?? '', p.tables])]} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={Clock} label="Hours worked" value={Math.round(hours).toLocaleString('en-PK')} sub={`${ppl.length} ${ppl.length === 1 ? 'person' : 'people'}`} />
          <Kpi icon={Fingerprint} label="Attendance" value={planned ? `${Math.round((came / planned) * 100)}%` : '—'} sub={planned ? `Came to ${came} of ${planned} shifts` : 'Plan shifts to see this'} />
          <Kpi icon={Timer} label="Overtime" value={h(over)} sub={over ? `More than 8 hours a day, mostly ${most.toLowerCase()}` : 'Over 8 hours a day'} />
          <Kpi icon={Wallet} label="Salary share" value={d.sales ? `${Math.round((d.salaries / d.sales) * 100)}%` : '—'} sub="Of sales" />
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <section aria-labelledby="teams" className={`${card} p-5`}>
            <h2 id="teams" className="mb-5 text-lg font-semibold">Hours by team</h2>
            {hours ? <Columns label="Hours by team" height={200} items={TEAMS.map((t) => ({ key: t, label: t, top: Math.round(byTeam[t].hours).toLocaleString('en-PK'), value: byTeam[t].hours, strong: byTeam[t].hours === peak && peak > 0, tip: `${t}: ${h(byTeam[t].hours)}` }))} /> : <Nothing>No clock-ins this month yet. They come from Attendance.</Nothing>}
          </section>
          <section aria-labelledby="waiters" className={`${card} p-5`}>
            <h2 id="waiters" className="mb-4 text-lg font-semibold">Tables served by waiter</h2>
            {waiters.length ? <BarList rows={waiters.map((p) => ({ key: p.id, label: p.name, right: p.tables, value: p.tables, lead: <Face name={p.name} /> }))} /> : <Nothing>Shows once waiters take table orders.</Nothing>}
          </section>
        </div>
        <section aria-label="Each person" className={`${card} overflow-x-auto p-3`}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]">{['Name', 'Hours', 'Late days', 'Absent', 'Guest rating'].map((x, i) => <th key={x} className={`px-3 py-2.5 font-semibold ${i === 0 ? 'rounded-l-[8px]' : i === 4 ? 'rounded-r-[8px]' : ''}`}>{x}</th>)}</tr></thead>
            <tbody className="divide-y divide-[#f0f0f2]">
              {ppl.length ? ppl.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-3"><span className="flex items-center gap-3"><Face name={p.name} /><span><span className="block">{p.name}</span><span className="block text-xs text-[#5f5f66]">{roleName(p.role)}</span></span></span></td>
                  <td className="px-3">{h(p.hours)}</td>
                  <td className="px-3">{p.late}</td>
                  <td className="px-3">{p.absent}</td>
                  <td className="px-3">{p.rating == null ? <span className="text-[#8e8e95]">—</span> : <span className="inline-flex items-center gap-1 font-semibold"><Star className="size-4 text-[#8a6a12]" aria-hidden />{p.rating.toFixed(1)}</span>}</td>
                </tr>
              )) : <tr><td colSpan={5} className="px-3 py-10 text-center text-[#5f5f66]">Nobody works at this branch yet. Add people on Employees.</td></tr>}
            </tbody>
          </table>
          <p className="px-3 pb-1 pt-3 text-xs text-[#8e8e95]">Late is more than 10 minutes after the shift starts. Absent is a planned shift with no clock-in and no approved leave. Guest rating is the meal ratings on orders they took.</p>
        </section>
      </div>
    </>
  );
}
