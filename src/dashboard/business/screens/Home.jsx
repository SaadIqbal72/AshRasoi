import Link from 'next/link';
import {
  Armchair, CalendarCheck, CaretRight, ChatCircleDots, CheckCircle, CookingPot, Desktop, Envelope, ForkKnife, Money, Package, Receipt, Storefront,
  Confetti, Truck, UsersThree, Warning, Wallet, ChartBar, Moped, ShoppingBag, Clock,
} from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { Dish } from '@/dashboard/waiter-and-cashier/components/ui';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { barGhost } from '@/dashboard/ai/components/bits';
import { Legend } from '@/dashboard/finance/components/charts';
import { Nothing, SampleNote } from '@/dashboard/finance/components/Gate';
import { HourChart } from '@/dashboard/business/components/Home';
import { getHome } from '@/dashboard/business/lib/data';
import { ROLE_NAME, SERVICE_NAME, initials, statusName, versus } from '@/dashboard/business/lib/options';
import { card } from '@/dashboard/stock/lib/styles';

const TZ = 'Asia/Karachi';
const time = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ }) : '');
const longDay = (d) => new Date(`${d}T12:00:00+05:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
const hourNow = () => Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: TZ }));
const greeting = (h) => (h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
const since = (iso) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ''}`.trim();
};
const minsAway = (iso) => {
  const m = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  return m <= 0 ? 'now' : m < 60 ? `in ${m} min` : `at ${time(iso)}`;
};
const SERVICE_ICON = { dine_in: ForkKnife, pickup: ShoppingBag, delivery: Moped };

function Section({ id, title, link, linkText, children, className = '' }) {
  return (
    <section aria-labelledby={id} className={`${card} p-5 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={id} className="text-lg font-semibold">{title}</h2>
        {link ? <Link href={link} className="inline-flex items-center gap-1 text-sm font-semibold text-[#b82118] hover:underline">{linkText}<CaretRight weight="bold" className="size-3.5" aria-hidden /></Link> : null}
      </div>
      {children}
    </section>
  );
}

/** One thing that needs a look, with a count and a link to where it is fixed. */
function Attention({ icon: Icon, count, label, href, tone = 'red' }) {
  const body = (
    <>
      <span className={`grid size-9 shrink-0 place-items-center rounded-full ${tone === 'red' ? 'bg-[#fdecea] text-[#b82118]' : 'bg-[#fff1d1] text-[#855300]'}`}><Icon weight="fill" className="size-4.5" aria-hidden /></span>
      <span className="min-w-0 flex-1 text-sm"><span className="font-semibold">{count}</span> <span className="text-[#3a3a3e]">{label}</span></span>
      {href ? <CaretRight className="size-4 text-[#8e8e95]" aria-hidden /> : null}
    </>
  );
  return <li>{href ? <Link href={href} className="flex items-center gap-3 rounded-[10px] px-2 py-2 hover:bg-[#f8f8f9]">{body}</Link> : <span className="flex items-center gap-3 px-2 py-2">{body}</span>}</li>;
}

/** The owner's first screen: today so far at this branch, what needs a look, and what is happening right now. */
export async function HomeScreen({ ctx }) {
  const d = await getHome(ctx.branch.branchId);
  const h = hourNow();
  const avg = d.orders ? d.sales / d.orders : 0;
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const a = d.attention;
  const todo = [
    a.lowStock ? { icon: Package, count: a.lowStock, label: `stock ${a.lowStock === 1 ? 'item is' : 'items are'} low or out`, href: '/dashboard/inventory' } : null,
    a.deliveries ? { icon: Truck, count: a.deliveries, label: `supplier ${a.deliveries === 1 ? 'delivery is' : 'deliveries are'} due`, href: '/dashboard/purchasing', tone: 'amber' } : null,
    a.pending ? { icon: CalendarCheck, count: a.pending, label: `${a.pending === 1 ? 'booking waits' : 'bookings wait'} to be confirmed`, href: '/dashboard/host' } : null,
    a.chats ? { icon: ChatCircleDots, count: a.chats, label: `${a.chats === 1 ? 'guest wants' : 'guests want'} a person in the chat`, href: '/dashboard/ai/conversations' } : null,
    a.enquiries ? { icon: Confetti, count: a.enquiries, label: `event ${a.enquiries === 1 ? 'enquiry needs' : 'enquiries need'} a reply`, href: '/dashboard/events', tone: 'amber' } : null,
    a.unpaid ? { icon: Wallet, count: rs(a.unpaid), label: 'of bills not paid yet', href: '/dashboard/expenses', tone: 'amber' } : null,
    a.messages ? { icon: Envelope, count: a.messages, label: `website ${a.messages === 1 ? 'message' : 'messages'} not answered`, tone: 'amber' } : null,
    d.kitchen.late ? { icon: Warning, count: d.kitchen.late, label: `${d.kitchen.late === 1 ? 'order is' : 'orders are'} running late`, href: '/dashboard/kitchen' } : null,
  ].filter(Boolean);
  const services = [['dine_in', '#d92b20'], ['pickup', '#f0803c'], ['delivery', '#8a6a12']];
  const sTotal = services.reduce((s, [k]) => s + (d.byService[k] ?? 0), 0);
  const topMax = Math.max(1, ...d.top.map((t) => t.qty));
  const brMax = Math.max(1, ...d.branches.map((b) => b.sales));
  const busyPct = d.tables.total ? Math.round((d.tables.busy / d.tables.total) * 100) : 0;
  const first = String(ctx.who ?? '').split(' ')[0];

  return (
    <>
      <TopBar title={`${greeting(h)}${first ? `, ${first}` : ''}`} sub={`${ctx.branch.branch} · ${longDay(d.today)}`} who={ctx.who} newOrder={false}>
        <Link href="/dashboard/reports/sales" className={barGhost}><ChartBar className="size-4" aria-hidden /><span className="hidden sm:inline">Reports</span></Link>
        <Link href="/dashboard/pos" className={barGhost}><Desktop className="size-4" aria-hidden /><span className="hidden sm:inline">Point of sale</span></Link>
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={Money} label="Sales today" value={rs(d.sales)} sub={versus(d.sales, d.salesYesterday, 'yesterday')} />
          <Kpi icon={Receipt} label="Orders" value={d.orders.toLocaleString('en-PK')} sub={versus(d.orders, d.ordersYesterday, 'yesterday')} />
          <Kpi icon={UsersThree} label="Guests dining in" value={d.guests.toLocaleString('en-PK')} sub={d.bookings.count ? `${plural(d.bookings.count, 'booking')} today, ${d.bookings.guests} guests` : 'No bookings today'} />
          <Kpi icon={Storefront} label="Average order" value={d.orders ? rs(avg) : '—'} sub={d.lastWeekTotal ? `Last ${new Date(`${d.today}T12:00:00+05:00`).toLocaleDateString('en-GB', { weekday: 'long', timeZone: TZ })}: ${rs(d.lastWeekTotal)} all day` : 'Fills in as orders come'} />
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section aria-labelledby="hours" className={`${card} p-5`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="hours" className="text-lg font-semibold">Sales by hour</h2>
              <Legend items={[['Today', '#d92b20'], ['Same day last week', '#8e8e95']]} />
            </div>
            {d.byHour.some((x) => x.today || x.lastWeek) ? <HourChart byHour={d.byHour} nowHour={h} /> : <Nothing>No sales today or on this day last week yet. The chart fills in as orders come.</Nothing>}
            <div className="mt-5 grid gap-3 border-t border-[#f0f0f2] pt-4 sm:grid-cols-3">
              {services.map(([k, color]) => {
                const I = SERVICE_ICON[k], v = d.byService[k] ?? 0;
                return (
                  <div key={k} className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-[10px] bg-[#f8f8f9]" style={{ color }}><I weight="fill" className="size-4.5" aria-hidden /></span>
                    <span className="min-w-0"><span className="block text-xs text-[#5f5f66]">{SERVICE_NAME[k]}</span><span className="block font-semibold">{rs(v)} <span className="text-xs font-normal text-[#8e8e95]">{sTotal ? `${Math.round((v / sTotal) * 100)}%` : ''}</span></span></span>
                  </div>
                );
              })}
            </div>
          </section>

          <Section id="todo" title="Needs a look">
            {todo.length ? <ul className="-mx-2 space-y-0.5">{todo.map((t) => <Attention key={t.label} {...t} />)}</ul> : (
              <p className="flex items-center gap-3 rounded-[10px] bg-[#e3f4eb] px-4 py-3 text-sm font-medium text-[#1c7549]"><CheckCircle weight="fill" className="size-5" aria-hidden />All clear. Nothing is waiting on you.</p>
            )}
          </Section>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-3">
          <Section id="now" title="Right now" link="/dashboard/live-tables" linkText="Floor">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[['New', d.kitchen.new, 'text-[#b82118]'], ['Cooking', d.kitchen.cooking, 'text-[#855300]'], ['Ready', d.kitchen.ready, 'text-[#1c7549]'], ['Late', d.kitchen.late, d.kitchen.late ? 'text-[#d92b20]' : 'text-[#8e8e95]']].map(([l, v, tone]) => (
                <div key={l} className="rounded-[10px] bg-[#f8f8f9] px-1 py-3"><p className={`font-display text-2xl leading-none ${tone}`}>{v}</p><p className="mt-1 text-xs text-[#5f5f66]">{l}</p></div>
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-xs text-[#8e8e95]"><CookingPot className="size-3.5" aria-hidden />Orders in the kitchen</p>
            <div className="mt-5">
              <div className="flex items-baseline justify-between text-sm"><span className="inline-flex items-center gap-1.5 font-medium"><Armchair className="size-4 text-[#5f5f66]" aria-hidden />Tables in use</span><span className="font-semibold">{d.tables.busy} of {d.tables.total}</span></div>
              <div className="mt-2 h-2 rounded-full bg-[#f0f0f2]" role="img" aria-label={`${busyPct}% of tables in use`}><div className="chart-x h-full rounded-full bg-[#d92b20]" style={{ width: `${busyPct}%` }} /></div>
              <p className="mt-2 text-xs text-[#8e8e95]">{d.waitlist ? `${plural(d.waitlist, 'party', 'parties')} on the waiting list` : 'Nobody waiting for a table'}</p>
            </div>
          </Section>

          <Section id="bookings" title="Coming in" link="/dashboard/host" linkText="Reservations">
            {d.bookings.next.length ? (
              <ul className="divide-y divide-[#f0f0f2]">
                {d.bookings.next.map((b) => {
                  const [st, tone] = statusName(b.status);
                  return (
                    <li key={b.id} className="flex items-center gap-3 py-2.5">
                      <span className="w-16 shrink-0 text-sm font-semibold">{time(b.at)}</span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{b.name || 'Guest'}</span><span className="block text-xs text-[#5f5f66]">{b.party} guests{b.table ? ` · table ${b.table}` : ''} · {minsAway(b.at)}</span></span>
                      <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{st}</span>
                    </li>
                  );
                })}
              </ul>
            ) : <Nothing>No more bookings today.</Nothing>}
          </Section>

          <Section id="staff" title="On shift" link="/dashboard/attendance" linkText="Attendance">
            <p className="text-sm text-[#5f5f66]"><span className="font-display text-2xl text-[#1f1f1f]">{d.staff.on}</span> clocked in{d.rota ? ` of ${d.rota} on today's rota` : ''}</p>
            {d.staff.people.length ? (
              <ul className="mt-3 space-y-2.5">
                {d.staff.people.slice(0, 6).map((p, i) => (
                  <li key={`${p.name}-${i}`} className="flex items-center gap-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#fbf3e1] text-xs font-bold text-[#8a6a12]">{initials(p.name)}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{p.name}</span><span className="block text-xs text-[#5f5f66]">{ROLE_NAME[p.role] ?? p.role}</span></span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#8e8e95]"><Clock className="size-3.5" aria-hidden />{since(p.since)}</span>
                  </li>
                ))}
                {d.staff.people.length > 6 ? <li className="text-xs text-[#8e8e95]">and {d.staff.people.length - 6} more</li> : null}
              </ul>
            ) : <p className="mt-3 text-sm text-[#8e8e95]">Nobody has clocked in yet.</p>}
          </Section>
        </div>

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
          <Section id="top" title="Selling most today" link="/dashboard/reports/products" linkText="Products">
            {d.top.length ? (
              <ul className="space-y-3.5">
                {d.top.map((t, i) => (
                  <li key={t.name} className="flex items-center gap-3">
                    <span className="w-4 text-sm font-semibold text-[#8e8e95]">{i + 1}</span>
                    <Dish src={t.image} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3 text-sm"><span className="truncate font-medium">{t.name}</span><span className="whitespace-nowrap font-semibold">{t.qty} sold</span></span>
                      <span className="mt-1.5 block h-1.5 rounded-full bg-[#f0f0f2]"><span className="chart-x block h-full rounded-full bg-[#d92b20]" style={{ width: `${Math.max(3, (t.qty / topMax) * 100)}%` }} /></span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : <Nothing>Nothing sold yet today.</Nothing>}
          </Section>

          <Section id="recent" title="Latest orders" link="/dashboard/orders" linkText="All orders">
            {d.recent.length ? (
              <div className="-mx-2 overflow-x-auto">
                <table className="w-full min-w-[460px] text-sm">
                  <thead><tr className="text-left text-xs text-[#8e8e95]"><th className="px-2 pb-2 font-medium">Order</th><th className="px-2 pb-2 font-medium">For</th><th className="px-2 pb-2 font-medium">Status</th><th className="px-2 pb-2 text-right font-medium">Total</th></tr></thead>
                  <tbody className="divide-y divide-[#f0f0f2]">
                    {d.recent.map((o) => {
                      const [st, tone] = statusName(o.status), I = SERVICE_ICON[o.service] ?? Receipt;
                      return (
                        <tr key={o.id}>
                          <td className="px-2 py-2.5"><span className="font-semibold">#{o.no}</span> <span className="text-xs text-[#8e8e95]">{time(o.at)}</span></td>
                          <td className="px-2 py-2.5"><span className="inline-flex items-center gap-1.5"><I className="size-4 text-[#5f5f66]" aria-hidden />{o.service === 'dine_in' ? (o.table ? `Table ${o.table}` : 'Dine in') : o.customer || SERVICE_NAME[o.service]}</span></td>
                          <td className="px-2 py-2.5"><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{st}</span></td>
                          <td className="px-2 py-2.5 text-right font-semibold">{rs(o.total)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <Nothing>No orders yet today.</Nothing>}
          </Section>
        </div>

        {d.branches.length > 1 ? (
          <Section id="branches" title="Every branch today" link="/dashboard/branches" linkText="Branches">
            <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
              {d.branches.map((b) => (
                <li key={b.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="inline-flex min-w-0 items-center gap-2"><span className="truncate font-medium">{b.name}</span>{b.id === ctx.branch.branchId ? <span className="rounded-full bg-[#fbf3e1] px-2 py-0.5 text-[11px] font-semibold text-[#8a6a12]">You are here</span> : null}{!b.open ? <span className="rounded-full bg-[#f0f0f2] px-2 py-0.5 text-[11px] font-semibold text-[#5f5f66]">Closed</span> : null}</span>
                    <span className="whitespace-nowrap font-semibold">{rs(b.sales)}</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-[#f0f0f2]"><div className="chart-x h-full rounded-full bg-[#d92b20]" style={{ width: `${b.sales ? Math.max(2, (b.sales / brMax) * 100) : 0}%` }} /></div>
                  <p className="mt-1 text-xs text-[#8e8e95]">{plural(b.orders, 'order')}</p>
                </li>
              ))}
            </ul>
          </Section>
        ) : null}
      </div>
    </>
  );
}
