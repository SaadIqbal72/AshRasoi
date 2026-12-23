import { CalendarCheck, Envelope, HandCoins, Receipt } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { EventBoard } from '@/dashboard/events/components/EventBoard';
import { getEvents } from '@/dashboard/events/lib/data';

export const metadata = { title: 'Events' };

/** Events: enquiries from the website, and parties from the first call until the night itself. */
export default async function EventsPage() {
  const ctx = await staffContext('/dashboard/events');
  const data = await getEvents(ctx.branch.branchId);
  const now = Date.now();
  const booked = data.events.filter((e) => e.stage === 'booked' && e.startsAt && new Date(e.startsAt).getTime() > now);
  const month = booked.filter((e) => new Date(e.startsAt).getTime() < now + 30 * 86_400_000);
  const quoted = data.events.filter((e) => e.stage === 'quoted');
  return (
    <>
      <TopBar title="Events" sub={`${ctx.branch.branch} branch, ${booked.length} booked ahead`} who={ctx.who} newOrder={false} />
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={Envelope} label="New enquiries" value={data.enquiries.length} sub={data.enquiries.length ? 'Call them back today' : 'All answered'} />
        <Kpi icon={CalendarCheck} label="Booked, next 30 days" value={month.length} sub={`${month.reduce((x, e) => x + (e.guests ?? 0), 0)} guests`} />
        <Kpi icon={Receipt} label="Quotes waiting" value={quoted.length} sub={quoted.length ? `${rs(quoted.reduce((x, e) => x + (e.quote ?? 0), 0))} in all` : 'None out'} />
        <Kpi icon={HandCoins} label="Deposits taken" value={rs(booked.reduce((x, e) => x + e.deposit, 0))} sub={`${rs(booked.reduce((x, e) => x + Math.max(0, (e.quote ?? 0) - e.deposit), 0))} still to collect`} />
      </div>
      <EventBoard data={data} />
    </>
  );
}
