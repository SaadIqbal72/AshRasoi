import { TopBar } from '../../../(waiter-and-cashier)/_components/TopBar';
import { getLive, staffContext } from '../../../(waiter-and-cashier)/_lib/data';
import { addDays, fromPk, isDate, pkDate, serviceDayStart } from '../../../_lib/when';
import { BookingsList } from '../../_components/BookingsList';
import { getBookings } from '../../_lib/data';

export const metadata = { title: 'All bookings' };

/** Every booking for a day or a week, with search. A day runs from 6 AM to 6 AM. */
export default async function BookingsPage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/host/bookings');
  const today = pkDate(serviceDayStart());
  const date = isDate(sp.date) ? sp.date : today;
  const range = sp.range === 'week' ? 'week' : 'day';
  const q = String(sp.q ?? '').slice(0, 40);
  const from = fromPk(date, '06:00'), to = fromPk(addDays(date, range === 'week' ? 7 : 1), '06:00');
  const [list, live] = await Promise.all([getBookings(ctx.branch.branchId, from, to, q), getLive(ctx.branch.branchId)]);
  const tables = live.tables.map(({ number, seats, area, floor, sessionId, billAsked }) => ({ number, seats, area, floor, sessionId, billAsked }));
  const guests = list.filter((r) => !['cancelled', 'no_show'].includes(r.status)).reduce((x, r) => x + r.party, 0);
  return (
    <>
      <TopBar title="All bookings" sub={`${list.length} ${list.length === 1 ? 'booking' : 'bookings'}, ${guests} guests`} search="Search name, phone or number" who={ctx.who} newOrder={false} />
      <BookingsList list={list} tables={tables} date={date} today={today} range={range} q={q} />
    </>
  );
}
