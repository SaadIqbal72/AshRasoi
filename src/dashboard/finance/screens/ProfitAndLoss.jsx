import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { Export, Period } from '@/dashboard/finance/components/Bar';
import { Columns } from '@/dashboard/finance/components/charts';
import { SampleNote } from '@/dashboard/finance/components/Gate';
import { getPnl } from '@/dashboard/finance/lib/data';
import { monthName, monthParam, monthShort, monthYear, monthsBack, short, thisMonth } from '@/dashboard/finance/lib/dates';
import { card } from '@/dashboard/finance/lib/styles';


const LINES = [['food', 'Food and drink'], ['salaries', 'Salaries'], ['rent', 'Rent'], ['utilities', 'Gas and electricity'], ['marketing', 'Marketing'], ['repairs', 'Repairs'], ['other', 'Other']];
const costs = (m) => LINES.reduce((s, [k]) => s + (m[k] ?? 0), 0);
function change(a, b) {
  if (!b) return a ? 'New' : 'Same';
  const p = ((a - b) / b) * 100;
  return Math.abs(p) < 0.05 ? 'Same' : `${p > 0 ? 'Up' : 'Down'} ${Math.abs(p).toFixed(1)}%`;
}

/** The screen itself, given who is signed in (ctx) and the address bar (sp). The page checks access first. */
export async function ProfitAndLossScreen({ ctx, sp }) {
  const month = monthParam(sp.month), now = thisMonth();
  const d = await getPnl(ctx.branch.branchId, month);
  const cost = costs(d.now), kept = d.now.sales - cost, prev = monthsBack(month, 1);
  const rows = [['sales', 'Sales'], ...LINES];
  return (
    <>
      <TopBar title="Profit and loss" sub={`${monthYear(month)}${month === now ? ' so far' : ''}`} who={ctx.who} newOrder={false}>
        <Period label={monthName(month)} options={Array.from({ length: 12 }, (_, i) => { const m = monthsBack(now, i); return [`/dashboard/reports/profit-and-loss?month=${m.slice(0, 7)}`, monthYear(m), m === month]; })} />
        <Export name={`profit-and-loss-${month.slice(0, 7)}`} rows={[['Line', monthYear(month), monthYear(prev), 'Change'], ...rows.map(([k, l]) => [l, d.now[k], d.before[k], change(d.now[k], d.before[k])]), ['Costs', cost, costs(d.before), change(cost, costs(d.before))], ['You kept', kept, d.before.sales - costs(d.before), '']]} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <section aria-label="This month in short" className="flex flex-wrap items-end justify-between gap-6 rounded-[12px] bg-[var(--color-base)] px-7 py-7 text-cream">
          <div>
            <p className="text-blush">{kept < 0 ? 'You lost' : 'You kept'}</p>
            <p className="text-[2.5rem] font-bold leading-tight">{rs(Math.abs(kept))}</p>
            <p className="text-sm text-blush">{d.now.sales ? `${Math.round((kept / d.now.sales) * 100)}% of everything you sold` : 'No sales this month yet'}</p>
          </div>
          <dl className="flex gap-8">
            <div><dt className="text-sm text-blush">Sales</dt><dd className="text-2xl font-bold">{rs(d.now.sales)}</dd></div>
            <div><dt className="text-sm text-blush">Costs</dt><dd className="text-2xl font-bold">{rs(cost)}</dd></div>
          </dl>
        </section>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section aria-labelledby="rupee" className={`${card} p-5`}>
            <h2 id="rupee" className="mb-4 text-lg font-semibold">Where each rupee went</h2>
            <ul className="divide-y divide-[#f0f0f2]">
              {LINES.map(([k, l]) => {
                const v = d.now[k], top = Math.max(1, ...LINES.map(([x]) => d.now[x]));
                return (
                  <li key={k} className="grid grid-cols-[minmax(0,150px)_minmax(0,1fr)_120px_44px] items-center gap-4 py-3.5 text-sm">
                    <span>{l}</span>
                    <span className="h-2 rounded-full bg-[#f0f0f2]"><span className="chart-x block h-full rounded-full bg-[#d92b20]" style={{ width: `${v > 0 ? Math.max(2, (v / top) * 100) : 0}%` }} /></span>
                    <span className="text-right font-semibold">{rs(v)}</span>
                    <span className="text-right text-[#5f5f66]">{d.now.sales ? `${Math.round((v / d.now.sales) * 100)}%` : '—'}</span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs text-[#8e8e95]">Costs come from Expenses. Salaries are the payslips paid for the month, or the pay worked out so far. The % is of sales.</p>
          </section>
          <section aria-labelledby="six" className={`${card} p-5`}>
            <h2 id="six" className="mb-5 text-lg font-semibold">Six months, profit</h2>
            <Columns label="Profit for the last six months" height={230}
              items={d.six.map((x, i) => ({ key: x.month, label: monthShort(x.month), top: short(x.profit), value: Math.max(0, x.profit), strong: i === d.six.length - 1, tip: `${monthYear(x.month)}: ${x.profit < 0 ? 'lost ' : ''}${rs(Math.abs(x.profit))}` }))} />
          </section>
        </div>
        <section aria-label="Each line against the month before" className={`${card} overflow-x-auto p-3`}>
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]"><th className="rounded-l-[8px] px-3 py-2.5 font-semibold">Line</th><th className="px-3 font-semibold">{monthName(month)}</th><th className="px-3 font-semibold">{monthName(prev)}</th><th className="rounded-r-[8px] px-3 font-semibold">Change</th></tr></thead>
            <tbody className="divide-y divide-[#f0f0f2]">
              {rows.map(([k, l]) => <tr key={k}><td className="px-3 py-3">{l}</td><td className="px-3">{rs(d.now[k])}</td><td className="px-3">{rs(d.before[k])}</td><td className="px-3 font-semibold">{change(d.now[k], d.before[k])}</td></tr>)}
              <tr className="font-semibold"><td className="px-3 py-3">You kept</td><td className="px-3">{rs(kept)}</td><td className="px-3">{rs(d.before.sales - costs(d.before))}</td><td className="px-3">{change(kept, d.before.sales - costs(d.before))}</td></tr>
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
