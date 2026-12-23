import { ArrowsClockwise, Coins, Sparkle, UsersThree } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { SampleNote } from '@/dashboard/finance/components/Gate';
import { CustomerBoard } from '@/dashboard/business/components/Customers';
import { getCustomers } from '@/dashboard/business/lib/data';
import { CUSTOMER_FILTERS, CUSTOMER_SORTS } from '@/dashboard/business/lib/options';

const pick = (v, list, d) => (list.some(([k]) => k === v) ? v : d);

/** Everyone who ordered or booked at any branch. The page checks access first. */
export async function CustomersScreen({ ctx, sp }) {
  const q = String(sp.q ?? '').slice(0, 60);
  const filter = pick(sp.filter, CUSTOMER_FILTERS, 'all'), sort = pick(sp.sort, CUSTOMER_SORTS, 'recent');
  const page = Math.max(1, Math.min(500, Number.parseInt(sp.page, 10) || 1));
  const d = await getCustomers(ctx.branch.branchId, { search: q, filter, sort, page });
  const back = d.buyers ? Math.round((d.returning / d.buyers) * 100) : null;
  return (
    <>
      <TopBar title="Customers" sub={d.total ? `${d.total.toLocaleString('en-PK')} people across every branch` : 'People who order and book'} who={ctx.who} newOrder={false} />
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={UsersThree} label="Customers" value={d.total.toLocaleString('en-PK')} sub="Known by phone or account" />
          <Kpi icon={Sparkle} label="New this month" value={d.new.toLocaleString('en-PK')} sub="First order or booking in 30 days" />
          <Kpi icon={ArrowsClockwise} label="Came back" value={back == null ? '—' : `${back}%`} sub={back == null ? 'Shows once people order' : `${d.returning} ordered more than once`} />
          <Kpi icon={Coins} label="Spend for each customer" value={d.buyers ? rs(d.avgSpend) : '—'} sub="All their orders added up" />
        </div>
        <CustomerBoard key={`${filter}-${sort}`} data={d} q={q} filter={filter} sort={sort} />
        <p className="text-xs text-[#8e8e95]">The same phone number on orders and bookings counts as one person. Cancelled orders are left out.</p>
      </div>
    </>
  );
}
