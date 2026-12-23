import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { getLive, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { fromPk, pkDate, serviceDayStart } from '@/dashboard/lib/when';
import { BookingCalendar, MonthNav } from '@/dashboard/host/components/BookingCalendar';
import { getBookings } from '@/dashboard/host/lib/data';
import { getEvents } from '@/dashboard/events/lib/data';

export const metadata = { title: 'Events calendar' };

const shift = (month, n) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};
const monthName = (month) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });

/** A month of events, in the same calendar as the bookings (Figma "Booking calendar"). Pakistan dates. */
export default async function EventsCalendarPage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/events/calendar');
  const today = pkDate(serviceDayStart());
  const thisMonth = today.slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month ?? '') ? sp.month : thisMonth;
  const [data, list, live] = await Promise.all([
    getEvents(ctx.branch.branchId, fromPk(`${month}-01`), fromPk(`${shift(month, 1)}-01`)),
    getBookings(ctx.branch.branchId, fromPk(`${month}-01`, '06:00'), fromPk(`${shift(month, 1)}-01`, '06:00')),
    getLive(ctx.branch.branchId),
  ]);
  const events = data.events.filter((e) => e.startsAt && e.stage !== 'lost');
  const bookings = list.filter((r) => !['cancelled', 'no_show'].includes(r.status))
    .map(({ id, no, name, party, table, startsAt, status }) => ({ id, no, name, party, table, startsAt, status }));
  const seats = live.tables.reduce((x, t) => x + (t.seats ?? 0), 0);
  const guests = events.filter((e) => e.stage === 'booked').reduce((x, e) => x + (e.guests ?? 0), 0);
  const [prev, next] = [shift(month, -1), shift(month, 1)];
  return (
    <>
      <TopBar title="Events calendar" sub={`${events.length} ${events.length === 1 ? 'event' : 'events'} this month, ${guests} booked guests`} who={ctx.who} newOrder={false}>
        <MonthNav base="/dashboard/events/calendar" prev={prev} next={next} prevLabel={monthName(prev)} nextLabel={monthName(next)} />
      </TopBar>
      <BookingCalendar base="/dashboard/events/calendar" month={month} today={today} thisMonth={thisMonth} bookings={bookings} events={events} packages={data.packages} seats={seats} />
    </>
  );
}
