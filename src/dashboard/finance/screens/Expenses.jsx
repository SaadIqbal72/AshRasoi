import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { addDays, isDate, pkDate } from '@/dashboard/lib/when';
import { Period } from '@/dashboard/finance/components/Bar';
import { Columns, Donut } from '@/dashboard/finance/components/charts';
import { AddExpenseButton, ExpenseTable } from '@/dashboard/finance/components/Expenses';
import { SampleNote } from '@/dashboard/finance/components/Gate';
import { getExpenses } from '@/dashboard/finance/lib/data';
import { short, span, weekday } from '@/dashboard/finance/lib/dates';
import { PIE } from '@/dashboard/finance/lib/options';
import { weekStart } from '@/dashboard/finance/lib/dates';
import { card } from '@/dashboard/finance/lib/styles';


/** Five fixed groups, so a category keeps its colour from week to week. */
const GROUPS = [['utilities', 'Utilities'], ['food', 'Food'], ['repairs', 'Repairs'], ['marketing', 'Marketing'], ['rest', 'Rent, delivery and other']];

/** The screen itself, given who is signed in (ctx) and the address bar (sp). The page checks access first. */
export async function ExpensesScreen({ ctx, sp }) {
  const today = pkDate(), thisWeek = weekStart(today);
  const asked = isDate(sp.week) ? weekStart(sp.week) : thisWeek;
  const week = asked > thisWeek || asked < addDays(thisWeek, -52 * 7) ? thisWeek : asked;
  const d = await getExpenses(ctx.branch.branchId, week);
  const name = (w) => (w === thisWeek ? 'This week' : w === addDays(thisWeek, -7) ? 'Last week' : span(w, addDays(w, 6)));
  const c = d.byCategory, rest = (c.rent ?? 0) + (c.delivery ?? 0) + (c.other ?? 0);
  const peak = Math.max(0, ...d.byDay.map((x) => x.amount));
  return (
    <>
      <TopBar title="Expenses" sub={`${week === thisWeek ? 'This week, ' : ''}${span(d.from, d.to)}`} who={ctx.who} newOrder={false}>
        <Period label={name(week)} options={Array.from({ length: 8 }, (_, i) => { const w = addDays(thisWeek, -7 * i); return [`/dashboard/expenses${i ? `?week=${w}` : ''}`, name(w), w === week]; })} />
        <AddExpenseButton />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <section aria-labelledby="spent" className={`${card} p-5`}>
            <h2 id="spent" className="text-lg font-semibold">Spent {week === thisWeek ? 'this week' : 'that week'}</h2>
            <p className="mt-3 text-[2rem] font-bold leading-tight">{rs(d.total)}</p>
            <p className="mt-1 text-sm text-[#5f5f66]">{d.unpaid ? `${rs(d.unpaid)} is still unpaid` : d.total ? 'All paid' : 'Nothing spent yet'}</p>
            <div className="mt-5">
              <Donut label="Spending by category" center={d.list.length} caption={d.list.length === 1 ? 'expense' : 'expenses'} empty="Add an expense to see where money goes"
                parts={GROUPS.map(([k, l], i) => ({ key: k, label: l, value: k === 'rest' ? rest : c[k] ?? 0, color: PIE[i] }))} />
            </div>
          </section>
          <section aria-labelledby="by-day" className={`${card} p-5`}>
            <h2 id="by-day" className="mb-5 text-lg font-semibold">By day</h2>
            <Columns label="Spending by day" height={170}
              items={d.byDay.map((x) => ({ key: x.day, label: x.day === today ? 'Today' : weekday(x.day), top: short(x.amount), value: x.amount, strong: peak > 0 && x.amount === peak, tip: `${weekday(x.day)}: ${rs(x.amount)}` }))} />
          </section>
        </div>
        <ExpenseTable data={d} canEdit />
      </div>
    </>
  );
}
