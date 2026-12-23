'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarBlank, CaretLeft, CaretRight, Plus, Warning } from '@phosphor-icons/react';
import { useAct, useLiveRefresh } from '@/dashboard/waiter-and-cashier/components/ui';
import { pkDate, pkLongDay, pkTime } from '@/dashboard/lib/when';
import { EventEditor } from '@/dashboard/events/components/EventEditor';
import { BookingForm } from './HostBits';

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const pad = (n) => String(n).padStart(2, '0');
/** A booking after midnight still belongs to the evening before (service day 6 AM to 6 AM). */
const serviceDate = (t) => pkDate(new Date(t).getTime() - 6 * 3600_000);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** How full a day is: guests booked against the seats in the branch. */
const LEVELS = [
  { key: 'quiet', label: 'Quiet', bar: 'bg-[#f6c4be]' },
  { key: 'busy', label: 'Busy', bar: 'bg-[#f08a3c]' },
  { key: 'full', label: 'Nearly full', bar: 'bg-[#d92b20]' },
];
const levelOf = (ratio) => LEVELS[ratio >= 0.6 ? 2 : ratio >= 0.35 ? 1 : 0];
const PHOTO = { weddings: '/images/places/long-hall.jpg', private: '/images/places/private-dinner.jpg' };

/** Last and next month, and New booking, for the top bar. */
export function MonthNav({ base, prev, next, prevLabel, nextLabel, tables }) {
  const [form, setForm] = useState(false);
  const { act, toast } = useAct();
  const line = 'inline-flex h-10 items-center gap-2 rounded-[8px] border border-line px-3.5 text-sm font-semibold text-cream transition-colors hover:border-gold hover:text-gold-light';
  return (
    <div className="flex items-center gap-2">
      <Link href={`${base}?month=${prev}`} className={line} aria-label={`Back to ${prevLabel}`}><CaretLeft weight="bold" className="size-4" /><span className="hidden sm:inline">{prevLabel}</span></Link>
      <Link href={`${base}?month=${next}`} className={line} aria-label={`On to ${nextLabel}`}><CaretRight weight="bold" className="size-4" /><span className="hidden sm:inline">{nextLabel}</span></Link>
      {tables ? <>
        <button type="button" onClick={() => setForm(true)} className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-gold px-4 text-sm font-semibold text-ink transition-colors hover:bg-gold-light"><Plus weight="bold" className="size-4" /><span className="hidden sm:inline">New booking</span></button>
        {form ? <BookingForm tables={tables} onClose={() => setForm(false)} onDone={(r) => { setForm(false); act('noop', async () => ({ ok: true }), r?.no ? `Booking ${r.no} saved` : 'Booking saved'); }} /> : null}
        {toast}
      </> : null}
    </div>
  );
}

/** Month of bookings and events, Sunday first, with the chosen day on the right. Same layout as Figma. */
export function BookingCalendar({ month, today, thisMonth, bookings, events, packages, seats, base = '/dashboard/host/calendar' }) {
  useLiveRefresh(30000);
  const { act, toast } = useAct();
  const [y, m] = month.split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = first.getUTCDay();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);

  const byDay = {};
  for (const r of bookings) (byDay[serviceDate(r.startsAt)] ??= []).push(r);
  const evDay = {};
  for (const e of events) (evDay[pkDate(e.startsAt)] ??= []).push(e);
  const capacity = seats > 0 ? seats : 64;

  const firstBusy = cells.find((d) => d && byDay[d]?.length);
  const [day, setDay] = useState(month === thisMonth ? today : firstBusy ?? `${month}-01`);
  const [open, setOpen] = useState(null);
  const list = [...(byDay[day] ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const evs = evDay[day] ?? [];
  const dayLong = pkLongDay(`${day}T12:00:00+05:00`).replace(',', '');
  const list6 = list.slice(0, 6);
  const tabBase = 'inline-flex h-11 items-center gap-2 rounded-full px-5 text-[0.9375rem] transition-colors';

  return (
    <div className="p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Calendar view" className="flex items-center rounded-full border border-[#e6e6e9] bg-white p-1.5">
          <span aria-current="page" className={`${tabBase} bg-[#fdecea] font-medium text-[#c62a1f]`}>
            <CalendarBlank className="size-5" aria-hidden />Month
            <span className="grid h-6 min-w-6 place-items-center rounded-full bg-[#d92b20] px-1.5 text-xs font-bold text-white">{bookings.length}</span>
          </span>
          <Link href={`/dashboard/host/bookings?date=${day}&range=week`} className={`${tabBase} text-[#3a3a3e] hover:text-[#1f1f1f]`}>Week</Link>
          <Link href={`/dashboard/host/bookings?date=${day}`} className={`${tabBase} text-[#3a3a3e] hover:text-[#1f1f1f]`}>Day</Link>
        </nav>
        {month !== thisMonth ? <Link href={base} className="text-sm font-semibold text-[#c62a1f] hover:underline">This month</Link> : null}
        <ul className="ml-auto flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#5f5f66]">
          {LEVELS.map((l) => <li key={l.key} className="flex items-center gap-1.5"><span className={`size-2.5 rounded-full ${l.bar}`} />{l.label}</li>)}
          <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-[var(--color-base)]" />Event</li>
        </ul>
      </div>

      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section aria-label="Month" className="rounded-[12px] border border-[#e6e6e9] bg-white p-3 sm:p-3.5">
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {WEEK.map((d) => <span key={d} className="grid h-8 place-items-center rounded-[6px] bg-[#fde3e0] text-xs font-semibold text-[#c62a1f] sm:text-[0.8125rem]">{d}</span>)}
            {cells.map((d, i) => {
              if (!d) return <span key={`x${i}`} aria-hidden className="min-h-[72px] rounded-[8px] bg-[#f5f5f6] sm:h-[148px]" />;
              const rs = byDay[d] ?? [], es = evDay[d] ?? [];
              const guests = rs.reduce((x, r) => x + (r.party ?? 0), 0);
              const ratio = guests / capacity, lvl = levelOf(ratio);
              const picked = d === day, isToday = d === today, n = Number(d.slice(-2));
              return (
                <button key={d} type="button" onClick={() => setDay(d)} aria-pressed={picked}
                  aria-label={`${pkLongDay(`${d}T12:00:00+05:00`)}: ${plural(rs.length, 'booking')}${es.length ? `, ${plural(es.length, 'event')}` : ''}`}
                  className={`flex min-h-[72px] flex-col rounded-[8px] p-2 text-left transition-colors sm:h-[148px] sm:p-3 ${picked ? 'border-2 border-[#d92b20] bg-[#fff5f4] sm:p-[11px]' : 'border border-[#e6e6e9] bg-white hover:border-[#f6c4be] hover:bg-[#fffafa]'}`}>
                  <span className={`text-sm font-semibold text-[#1f1f1f] sm:text-[0.9375rem] ${isToday ? 'grid size-6 place-items-center rounded-full bg-[#d92b20] text-white sm:size-7' : ''}`}>{n}</span>
                  <span className="mt-1.5 hidden text-xs text-[#5f5f66] sm:block">{plural(rs.length, 'booking')}</span>
                  <span className="mt-1 text-[10px] font-semibold text-[#5f5f66] sm:hidden">{rs.length || ''}</span>
                  <span className="mt-auto block w-full">
                    {es.length ? (
                      <span className="block truncate rounded-[4px] bg-[var(--color-base)] px-1.5 py-1 text-[10px] font-medium text-cream sm:text-xs">{es[0].kind}{es.length > 1 ? ` +${es.length - 1}` : ''}</span>
                    ) : (
                      <span className="block h-1.5 w-full overflow-hidden rounded-full bg-[#f0f0f2]">
                        {rs.length ? <span className={`chart-x block h-full rounded-full ${lvl.bar}`} style={{ width: `${Math.max(8, Math.min(100, ratio * 100))}%` }} /> : null}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <aside aria-label={`${dayLong} bookings`} className="rounded-[12px] border border-[#e6e6e9] bg-white p-4">
          <h2 className="text-lg font-bold text-[#1f1f1f]">{dayLong}</h2>
          <p className="mt-0.5 text-sm text-[#5f5f66]">{plural(list.length, 'booking')}{evs.length ? ` and ${plural(evs.length, 'event')}` : ''}</p>

          {evs.map((e) => (
            <div key={e.id} className="mt-3">
              <button type="button" onClick={() => setOpen(e)} className="group block w-full overflow-hidden rounded-[10px] text-left">
                <span className="relative block h-44 bg-[#2a0509]">
                  <Image src={PHOTO[e.packageId] ?? '/images/pages/hall.jpg'} alt="" fill sizes="320px" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                </span>
                <span className="block bg-[var(--color-base)] px-3.5 py-3">
                  <span className="block font-semibold text-cream">{e.kind}, {e.name}</span>
                  <span className="mt-0.5 block text-xs text-blush">{[pkTime(e.startsAt), e.guests ? `${e.guests} guests` : null, e.area ? e.area.toLowerCase() : null].filter(Boolean).join(', ')}</span>
                </span>
              </button>
              {e.area ? (
                <p className="mt-3 flex gap-2.5 rounded-[8px] bg-[#fdf3d6] px-3 py-2.5 text-xs leading-relaxed text-[#8a5a00]">
                  <Warning className="mt-0.5 size-5 shrink-0" aria-hidden />
                  {e.area === 'Whole restaurant' ? 'The whole restaurant is booked for this event. No other guests that evening.' : `${e.area} is closed to guests. Only the other areas take bookings.`}
                </p>
              ) : null}
            </div>
          ))}

          {list.length ? (
            <ul className="mt-2">
              {list6.map((r) => (
                <li key={r.id} className="border-b border-[#e6e6e9]">
                  <Link href={`/dashboard/host/bookings?date=${day}&q=${r.no}`} className="flex items-center gap-3 py-3 hover:bg-[#fafafa]">
                    <span className="w-[4.5rem] shrink-0 text-[0.9375rem] font-semibold text-[#c62a1f]">{pkTime(r.startsAt)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-[#1f1f1f]">{r.name}</span>
                      <span className="block truncate text-xs text-[#5f5f66]">{plural(r.party, 'guest')}{r.table ? `, table ${r.table}` : ''}</span>
                    </span>
                    <CaretRight className="size-4 shrink-0 text-[#5f5f66]" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 rounded-[8px] bg-[#f5f5f6] px-3 py-4 text-center text-sm text-[#5f5f66]">No bookings on this day.</p>}

          <Link href={`/dashboard/host/bookings?date=${day}`} className="mt-4 grid h-11 place-items-center rounded-[8px] border border-[#d5d5da] text-[0.9375rem] font-semibold text-[#1f1f1f] transition-colors hover:bg-[#f5f5f6]">
            {list.length > 0 ? `See all ${list.length}` : 'Open the day'}
          </Link>
        </aside>
      </div>

      {open ? <EventEditor event={open} packages={packages} onClose={() => setOpen(null)} onSaved={(e) => { setOpen(null); act('noop', async () => ({ ok: true }), `Event ${e.no} saved`); }} /> : null}
      {toast}
    </div>
  );
}
