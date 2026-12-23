import { ChartLineUp, Money, Receipt, Star } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { Dish } from '@/dashboard/waiter-and-cashier/components/ui';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { Export, Period } from '@/dashboard/finance/components/Bar';
import { BarList, Columns, Donut, Legend } from '@/dashboard/finance/components/charts';
import { Nothing, SampleNote } from '@/dashboard/finance/components/Gate';
import { getSales } from '@/dashboard/finance/lib/data';
import { dayMonth, short, span, weekday, weekdayLong } from '@/dashboard/finance/lib/dates';
import { PIE, SALES_DAYS } from '@/dashboard/finance/lib/options';
import { card } from '@/dashboard/finance/lib/styles';


const half = (x) => (x % 24 >= 12 ? 'PM' : 'AM');
const clock = (x) => `${((x + 11) % 12) + 1}`;
/** "8 to 9 PM", "11 AM to 12 PM", "11 PM to 12 AM". */
const hourName = (h) => (half(h) === half(h + 1) ? `${clock(h)} to ${clock(h + 1)} ${half(h)}` : `${clock(h)} ${half(h)} to ${clock(h + 1)} ${half(h + 1)}`);

/** Days as columns; more than a month is shown a week to a column. */
function columns(d) {
  if (d.byDay.length <= 31) {
    return d.byDay.map((x, i) => {
      const last = i === d.byDay.length - 1;
      return { key: x.day, label: last ? 'Today' : d.days <= 7 ? weekday(x.day) : dayMonth(x.day).split(' ')[0], top: short(x.sales), value: x.sales, strong: last, tip: `${last ? 'Today' : `${weekday(x.day)} ${dayMonth(x.day)}`}: ${rs(x.sales)}, ${x.orders} orders` };
    });
  }
  const weeks = [];
  for (let i = d.byDay.length; i > 0; i -= 7) weeks.unshift(d.byDay.slice(Math.max(0, i - 7), i));
  return weeks.map((w, i) => {
    const s = w.reduce((a, x) => a + x.sales, 0), last = i === weeks.length - 1;
    return { key: w[0].day, label: last ? 'This week' : dayMonth(w[0].day), top: short(s), value: s, strong: last, tip: `${dayMonth(w[0].day)} to ${dayMonth(w[w.length - 1].day)}: ${rs(s)}` };
  });
}

/** The screen itself, given who is signed in (ctx) and the address bar (sp). The page checks access first. */
export async function SalesReportScreen({ ctx, sp }) {
  const days = SALES_DAYS.includes(Number(sp.days)) ? Number(sp.days) : 7;
  const d = await getSales(ctx.branch.branchId, days);
  const avg = d.orders ? d.sales / d.orders : 0, prevAvg = d.prevOrders ? d.prevSales / d.prevOrders : 0;
  const m = d.methods, paid = m.cash + m.card + m.wallet;
  return (
    <>
      <TopBar title="Sales report" sub={span(d.from, d.to)} who={ctx.who} newOrder={false}>
        <Period label={`Last ${days} days`} options={SALES_DAYS.map((n) => [`/dashboard/reports/sales?days=${n}`, `Last ${n} days`, n === days])} />
        <Export name={`sales-${d.from}-to-${d.to}`} rows={[['Day', 'Sales', 'Orders'], ...d.byDay.map((x) => [x.day, x.sales, x.orders])]} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={Money} label="Sales" value={rs(d.sales)} sub="Today is still open" />
          <Kpi icon={Receipt} label="Orders" value={d.orders.toLocaleString('en-PK')} sub={`${Math.round(d.orders / days)} a day`} />
          <Kpi icon={ChartLineUp} label="Average order" value={d.orders ? rs(avg) : '—'} sub={prevAvg ? `${rs(prevAvg)} the ${days} days before` : 'Nothing to compare yet'} />
          <Kpi icon={Star} label="Best day" value={d.best ? weekdayLong(d.best.day) : '—'} sub={d.best ? `${rs(d.best.sales)}, ${dayMonth(d.best.day)}` : 'No sales yet'} />
        </div>
        <section aria-labelledby="by-day" className={`${card} p-5`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="by-day" className="text-lg font-semibold">Sales by {d.byDay.length > 31 ? 'week' : 'day'}</h2>
            <Legend items={[[d.byDay.length > 31 ? 'This week' : 'Today', '#d92b20'], ['Earlier', '#f6cfcb']]} />
          </div>
          {d.sales ? <Columns label="Sales by day" items={columns(d)} height={d.byDay.length > 14 ? 160 : 220} /> : <Nothing>No sales from {dayMonth(d.from)} to today yet.</Nothing>}
        </section>
        <div className="grid items-start gap-5 lg:grid-cols-3">
          <section aria-labelledby="pay" className={`${card} p-5`}>
            <h2 id="pay" className="mb-4 text-lg font-semibold">Payment method</h2>
            <Donut label="Orders by payment method" center={paid.toLocaleString('en-PK')} caption="orders" empty="Shows once orders are paid"
              parts={[{ key: 'cash', label: 'Cash', value: m.cash, color: PIE[0] }, { key: 'card', label: 'Card', value: m.card, color: PIE[1] }, { key: 'wallet', label: 'Mobile wallet', value: m.wallet, color: PIE[2] }]} />
          </section>
          <section aria-labelledby="best" className={`${card} p-5`}>
            <h2 id="best" className="mb-3 text-lg font-semibold">Best sellers</h2>
            {d.sellers.length ? (
              <ul className="divide-y divide-[#f0f0f2]">
                {d.sellers.map((s) => (
                  <li key={s.name} className="flex items-center gap-3 py-3">
                    <Dish src={s.image} size={44} />
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm">{s.name}</span><span className="block text-xs text-[#5f5f66]">{s.sold} sold</span></span>
                    <span className="text-sm font-semibold">{rs(s.sales)}</span>
                  </li>
                ))}
              </ul>
            ) : <Nothing>No dishes sold yet.</Nothing>}
          </section>
          <section aria-labelledby="hours" className={`${card} p-5`}>
            <h2 id="hours" className="mb-4 text-lg font-semibold">Busiest hours</h2>
            {d.hours.length ? <BarList rows={d.hours.map((h) => ({ key: h.hour, label: hourName(h.hour), right: `${h.orders} orders`, value: h.orders }))} /> : <Nothing>No orders yet.</Nothing>}
          </section>
        </div>
      </div>
    </>
  );
}
