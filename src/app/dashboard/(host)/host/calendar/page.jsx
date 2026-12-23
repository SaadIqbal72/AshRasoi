import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { getLive, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { fromPk, pkDate, serviceDayStart } from '@/dashboard/lib/when';
import { getEvents } from '@/dashboard/events/lib/data';
import { BookingCalendar, MonthNav } from '@/dashboard/host/components/BookingCalendar';
import { getBookings } from '@/dashboard/host/lib/data';

export const metadata = { title: 'Booking calendar' };

const shift = (month, n) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};
const monthName = (month) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });

/** A month of bookings and events, as in Figma. A service day runs from 6 AM to 6 AM, Pakistan time. */
export default async function BookingCalendarPage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/host/calendar');
  const today = pkDate(serviceDayStart());
  const thisMonth = today.slice(0, 7);
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month ?? '') ? sp.month : thisMonth;
  const from = fromPk(`${month}-01`, '06:00'), to = fromPk(`${shift(month, 1)}-01`, '06:00');
  const [list, ev, live] = await Promise.all([
    getBookings(ctx.branch.branchId, from, to),
    getEvents(ctx.branch.branchId, fromPk(`${month}-01`), fromPk(`${shift(month, 1)}-01`)),
    getLive(ctx.branch.branchId),
  ]);
  const bookings = list.filter((r) => !['cancelled', 'no_show'].includes(r.status))
    .map(({ id, no, name, party, table, startsAt, status }) => ({ id, no, name, party, table, startsAt, status }));
  const events = ev.events.filter((e) => e.startsAt && e.stage !== 'lost');
  const seats = live.tables.reduce((x, t) => x + (t.seats ?? 0), 0);
  const tables = live.tables.map(({ number, seats: s, area, floor, sessionId, billAsked }) => ({ number, seats: s, area, floor, sessionId, billAsked }));
  const [prev, next] = [shift(month, -1), shift(month, 1)];
  const title = new Date(`${month}-01T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return (
    <>
      <TopBar title="Booking calendar" sub={`${title}, ${bookings.length} ${bookings.length === 1 ? 'booking' : 'bookings'}`} who={ctx.who} newOrder={false}>
        <MonthNav base="/dashboard/host/calendar" prev={prev} next={next} prevLabel={monthName(prev)} nextLabel={monthName(next)} tables={tables} />
      </TopBar>
      <BookingCalendar month={month} today={today} thisMonth={thisMonth} bookings={bookings} events={events} packages={ev.packages} seats={seats} tables={tables} />
    </>
  );
}
