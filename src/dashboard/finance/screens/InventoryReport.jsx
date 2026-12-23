import Link from 'next/link';
import { Clock, CookingPot, Package, Question, Trash } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { Export, Period } from '@/dashboard/finance/components/Bar';
import { Donut, Legend } from '@/dashboard/finance/components/charts';
import { SampleNote } from '@/dashboard/finance/components/Gate';
import { UseAndBuy } from '@/dashboard/finance/components/Views';
import { getInventory } from '@/dashboard/finance/lib/data';
import { monthName, monthParam, monthYear, monthsBack, thisMonth } from '@/dashboard/finance/lib/dates';
import { PIE } from '@/dashboard/finance/lib/options';
import { card } from '@/dashboard/finance/lib/styles';

const q = (n, u) => `${Number(n.toFixed(1))} ${u}`;

/** The screen itself, given who is signed in (ctx) and the address bar (sp). The page checks access first. */
export async function InventoryReportScreen({ ctx, sp }) {
  const month = monthParam(sp.month), now = thisMonth();
  const d = await getInventory(ctx.branch.branchId, month);
  const sub = `${month === now ? `${monthName(month)} so far` : monthYear(month)}`;
  if (!d) {
    return (
      <>
        <TopBar title="Inventory report" sub={sub} who={ctx.who} newOrder={false} />
        <div className="px-5 py-5 lg:px-6">
          <section className={`${card} max-w-2xl p-6`}>
            <Package weight="fill" className="size-8 text-[var(--color-base)]" aria-hidden />
            <h2 className="mt-3 font-display text-2xl text-[var(--color-base)]">Starts when stock is counted</h2>
            <p className="mt-2 text-sm text-[#5f5f66]">This report needs what you buy, what each dish uses and your stock counts. Add your stock on the Inventory screen and give dishes a recipe; this page then fills in on its own.</p>
            <div className="mt-4 flex flex-wrap gap-2"><Link href="/dashboard/inventory" className="inline-flex h-10 items-center rounded-[8px] bg-[#d92b20] px-4 text-sm font-semibold text-white hover:bg-[#b82118]">Open Inventory</Link><Link href="/dashboard/recipes" className="inline-flex h-10 items-center rounded-[8px] px-4 text-sm font-semibold ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]">Open Recipes</Link></div>
            <p className="mt-2 text-sm text-[#5f5f66]">Until then, food you buy is in Expenses and shows in Profit and loss.</p>
          </section>
        </div>
      </>
    );
  }
  const wasteShare = d.used ? (d.wasted / d.used) * 100 : 0;
  return (
    <>
      <TopBar title="Inventory report" sub={sub} who={ctx.who} newOrder={false}>
        <Period label={monthName(month)} options={Array.from({ length: 6 }, (_, i) => { const m = monthsBack(now, i); return [`/dashboard/reports/inventory?month=${m.slice(0, 7)}`, monthYear(m), m === month]; })} />
        <Export name={`inventory-${month.slice(0, 7)}`} rows={[['Item', 'Should be', 'Counted', 'Missing', 'Cost'], ...d.gaps.map((g) => [g.item, q(g.should, g.unit), q(g.counted, g.unit), q(g.should - g.counted, g.unit), g.cost])]} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={CookingPot} label="Used in cooking" value={rs(d.used)} sub={d.sales ? `${Math.round((d.used / d.sales) * 100)}% of sales` : 'No sales yet'} />
          <Kpi icon={Trash} label="Wasted" value={rs(d.wasted)} sub={`${wasteShare.toFixed(1)}% of what you used`} />
          <Kpi icon={Question} label="Missing in counts" value={rs(d.missing)} sub={d.goal != null ? `Goal under ${rs(d.goal)}` : 'Found when stock is counted'} />
          <Kpi icon={Clock} label="Stock lasts" value={d.stockDays != null ? `${d.stockDays} days` : '—'} sub={d.stockDays != null ? 'At the pace you cook' : 'Needs sales with recipes'} />
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <section aria-labelledby="use" className={`${card} p-5`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="use" className="text-lg font-semibold">Use and waste by week</h2><Legend items={[['Used', '#d92b20'], ['Bought', '#f0803c']]} /></div>
            <UseAndBuy weeks={d.weeks} />
          </section>
          <section aria-labelledby="why" className={`${card} p-5`}>
            <h2 id="why" className="mb-4 text-lg font-semibold">Why food was wasted</h2>
            <Donut label="Why food was wasted" center={`${wasteShare.toFixed(1)}%`} caption="wasted" empty="No waste logged this month"
              parts={[{ key: 's', label: 'Spoiled', value: d.why.spoiled, color: PIE[0] }, { key: 'c', label: 'Cooked wrong', value: d.why.cooked, color: PIE[1] }, { key: 'l', label: 'Left over', value: d.why.left, color: PIE[2] }]} />
          </section>
        </div>
        <section aria-labelledby="gaps" className={`${card} overflow-x-auto p-3`}>
          <h2 id="gaps" className="px-2 pb-3 pt-2 text-lg font-semibold">Biggest gaps in the last count</h2>
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]">{['Item', 'Should be', 'Counted', 'Missing', 'Cost'].map((h, i) => <th key={h} className={`px-3 py-2.5 font-semibold ${i === 0 ? 'rounded-l-[8px]' : i === 4 ? 'rounded-r-[8px]' : ''}`}>{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-[#f0f0f2]">
              {d.gaps.map((g) => <tr key={g.item}><td className="px-3 py-3">{g.item}</td><td className="px-3">{q(g.should, g.unit)}</td><td className="px-3">{q(g.counted, g.unit)}</td><td className="px-3 text-[#d92b20]">{q(g.should - g.counted, g.unit)}</td><td className="px-3 font-semibold">{rs(g.cost)}</td></tr>)}
              {!d.gaps.length ? <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5f5f66]">No gaps this month. Every count matched.</td></tr> : null}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
