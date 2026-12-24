'use server';
import { redirect } from 'next/navigation';
import { saveBooking } from '@/website/lib/data/orders';
import { getChrome, getLiveSnapshot } from '@/website/lib/data';
import { emailError, formatPhone, nameError, phoneError } from '@/website/lib/validate';
import { FULL_TIMES, TIMES } from '@/website/lib/booking';

export async function bookTableAction(_, f) {
  const { getGuest } = await import('@/website/lib/auth/session');
  if (!(await getGuest())) return { message: 'Please sign in to reserve a table. It keeps the booking under your name.' };
  const v = (k) => String(f.get(k) ?? '').trim();
  const table = Number(v('table')), guests = Number(v('guests')), time = v('time');
  const values = { name: v('name'), phone: v('phone'), email: v('email'), note: v('note') };
  const errors = {};
  const n = nameError(v('name')); if (n) errors.name = n;
  const p = phoneError(v('phone')); if (p) errors.phone = p;
  const e = emailError(v('email')); if (e) errors.email = e;
  if (Object.keys(errors).length) return { errors, message: 'Some details need a fix. They are marked in red.', values };
  if (!TIMES.includes(time) || !table || !guests) return { message: 'Something went wrong with the table or time. Go back to the map and pick again.', values };
  if (FULL_TIMES.includes(time)) redirect(`/live-tables/full?time=${encodeURIComponent(time)}`);

  const [live, { branchName }] = await Promise.all([getLiveSnapshot(), getChrome()]);
  const t = live.tables.find((x) => x.number === table);
  if (!t) return { message: 'We could not find that table. Go back to the map and pick again.', values };
  const floor = live.floors.find((x) => x.id === t.floorId);
  let res;
  try {
  res = await saveBooking(
    { table, guests, date: 'Tonight', time, name: v('name'), phone: formatPhone(v('phone')), email: v('email') || undefined, occasion: v('occasion') || undefined, note: v('note') || undefined },
    { branchName, floorName: floor?.name ?? '', area: t.area, seats: t.seats, taken: t.status === 'reserved' || t.status === 'seated' },
  );
  } catch { return { message: 'We could not save the booking. Please try again, or call 042 555 0164.', values }; }
  if (!res.ok) {
    if (res.reason === 'too_many') return { message: `Table ${table} has ${t.seats} seats. Pick fewer guests or a bigger table.`, values };
    if (res.reason === 'past') return { message: `${time} has already passed tonight. Go back to the map and pick a later time.`, values };
    redirect(`/live-tables/taken?table=${table}&time=${encodeURIComponent(time)}`);
  }
  redirect(`/live-tables/booked/${res.booking.number}?p=${res.booking.phone.replace(/\D/g, '').slice(-4)}`);
}
