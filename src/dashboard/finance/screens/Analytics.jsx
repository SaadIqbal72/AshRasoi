import { ArrowsClockwise, Money, QrCode, UsersThree } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { Export, Period } from '@/dashboard/finance/components/Bar';
import { Donut, Legend } from '@/dashboard/finance/components/charts';
import { Nothing, SampleNote } from '@/dashboard/finance/components/Gate';
import { BusyTimes, WeeklySales } from '@/dashboard/finance/components/Views';
import { getAnalytics } from '@/dashboard/finance/lib/data';
import { dayMonth, pct, short } from '@/dashboard/finance/lib/dates';
import { WEEKS } from '@/dashboard/finance/lib/options';
import { card } from '@/dashboard/finance/lib/styles';


const change = (a, b, what) => {
  if (!b) return a ? `No sales in the ${what} before` : 'No sales yet';
  const p = Math.round(((a - b) / b) * 100);
  return p === 0 ? `Same as the ${what} before` : `${p > 0 ? 'Up' : 'Down'} ${Math.abs(p)}% on the ${what} before`;
};

/** The screen itself, given who is signed in (ctx) and the address bar (sp). The page checks access first. */
export async function AnalyticsScreen({ ctx, sp }) {
  const weeks = WEEKS.includes(Number(sp.weeks)) ? Number(sp.weeks) : 12;
  const d = await getAnalytics(ctx.branch.branchId, weeks);
  const back = pct(d.cameBack, d.known), qr = pct(d.qr, d.dineIn);
  const spend = d.guests ? d.sales / d.guests : null;
  const any = d.series.some((w) => w.sales || w.before);
  return (
    <>
      <TopBar title="Analytics" sub={`Last ${weeks} weeks`} who={ctx.who} newOrder={false}>
        <Period label={`${weeks} weeks`} options={WEEKS.map((w) => [`/dashboard/analytics?weeks=${w}`, `Last ${w} weeks`, w === weeks])} />
        <Export name={`analytics-${weeks}-weeks`} rows={[['Week starting', 'This period', 'Period before'], ...d.series.map((w) => [w.start, w.sales, w.before])]} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={Money} label="Sales" value={`Rs ${short(d.sales)}`} sub={change(d.sales, d.prevSales, `${weeks} weeks`)} />
          <Kpi icon={UsersThree} label="Guests" value={d.guests.toLocaleString('en-PK')} sub={`${Math.round(d.guests / weeks).toLocaleString('en-PK')} a week`} />
          <Kpi icon={ArrowsClockwise} label="Came back" value={back == null ? '—' : `${back}%`} sub={back == null ? 'Needs a phone number on orders' : 'Within 30 days'} />
          <Kpi icon={QrCode} label="QR orders" value={qr == null ? '—' : `${qr}%`} sub="Of dine in orders" />
        </div>
        <section aria-labelledby="weekly" className={`${card} p-5`}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="weekly" className="text-lg font-semibold">Weekly sales</h2>
            <Legend items={[['This period', '#d92b20'], ['Period before', '#8e8e95']]} />
          </div>
          {any ? <WeeklySales series={d.series} /> : <Nothing>No sales in the last {weeks * 2} weeks yet. The chart fills in as orders come.</Nothing>}
        </section>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section aria-labelledby="busy" className={`${card} p-5`}>
            <h2 id="busy" className="mb-4 text-lg font-semibold">Busiest times</h2>
            <BusyTimes heat={d.heat} />
            <p className="mt-2 text-xs text-[#8e8e95]">Noon is until 4 PM, 4 PM is until 7 PM, and 10 PM runs past midnight.</p>
          </section>
          <section aria-labelledby="guests" className={`${card} p-5`}>
            <h2 id="guests" className="mb-4 text-lg font-semibold">Guests</h2>
            <Donut label="New guests and guests who came back" center={d.guests.toLocaleString('en-PK')} caption="guests" empty="Shows once orders have phone numbers"
              parts={[{ key: 'new', label: 'New', value: d.known - d.cameBack, color: '#f0803c' }, { key: 'back', label: 'Came back', value: d.cameBack, color: '#d92b20' }]} />
            <dl className="mt-5 space-y-3 border-t border-[#f0f0f2] pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-[#5f5f66]">Average visit</dt><dd className="font-semibold">{d.avgVisit ? `${d.avgVisit} min` : '—'}</dd></div>
              <div className="flex justify-between"><dt className="text-[#5f5f66]">Average spend for each guest</dt><dd className="font-semibold">{spend ? rs(spend) : '—'}</dd></div>
            </dl>
            <p className="mt-3 text-xs text-[#8e8e95]">New and came back count guests we know by phone or account, {dayMonth(d.from)} to today.</p>
          </section>
        </div>
      </div>
    </>
  );
}
