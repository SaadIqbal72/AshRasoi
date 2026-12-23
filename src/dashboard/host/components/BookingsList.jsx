'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarPlus, CaretLeft, CaretRight, Users } from '@phosphor-icons/react';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { useAct, useLiveRefresh, useNow } from '@/dashboard/waiter-and-cashier/components/ui';
import { addDays, pkDay, pkLongDay, pkTime } from '@/dashboard/lib/when';
import { bookingStepAction } from '@/dashboard/host/lib/actions';
import { BookingActions, BookingForm, CHANNEL, Pill, TablePicker, bookingState, liveBusyFor } from './HostBits';

const STATUS = [['all', 'All'], ['coming', 'Coming'], ['seated', 'Seated'], ['completed', 'Left'], ['no_show', 'No show'], ['cancelled', 'Cancelled']];
const inStatus = (r, k) => k === 'all' || (k === 'coming' ? ['pending', 'confirmed'].includes(r.status) : r.status === k);

/** All bookings for a day or a week: a table on big screens, cards on phones. */
export function BookingsList({ list, tables, date, today, range, q }) {
  useLiveRefresh(15000);
  const now = useNow(30000);
  const { act, busy, toast } = useAct();
  const [status, setStatus] = useState('all');
  const [form, setForm] = useState(false);
  const [pick, setPick] = useState(null);
  const href = (d, r = range) => `/dashboard/host/bookings?${new URLSearchParams({ date: d, range: r, ...(q ? { q } : {}) })}`;
  const shown = list.filter((r) => inStatus(r, status));
  const days = [...new Set(shown.map((r) => pkDay(r.startsAt)))];
  const step = range === 'week' ? 7 : 1;
  const picked = (n) => {
    const p = pick; setPick(null);
    return p.kind === 'seat'
      ? act(`${p.r.id}:seated`, () => bookingStepAction(p.r.id, 'seated', { table: n }), `${p.r.name} seated at table ${n}`)
      : act(`${p.r.id}:move`, () => bookingStepAction(p.r.id, null, { table: n }), `Booking ${p.r.no} moved to table ${n}`);
  };

  return (
    <div className="p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-[10px] bg-white p-1 ring-1 ring-[#e6e6e9]">
          <Link href={href(addDays(date, -step))} aria-label="Earlier" className="grid size-8 place-items-center rounded-[8px] hover:bg-[#f5f5f6]"><CaretLeft className="size-4" /></Link>
          <form action="/dashboard/host/bookings" className="flex items-center">
            <input type="hidden" name="range" value={range} />
            {q ? <input type="hidden" name="q" value={q} /> : null}
            <label className="sr-only" htmlFor="bk-date">Date</label>
            <input id="bk-date" type="date" name="date" defaultValue={date} key={date} onChange={(e) => e.target.form.requestSubmit()} className="h-8 rounded-[8px] px-2 text-sm font-semibold outline-none" />
          </form>
          <Link href={href(addDays(date, step))} aria-label="Later" className="grid size-8 place-items-center rounded-[8px] hover:bg-[#f5f5f6]"><CaretRight className="size-4" /></Link>
          {date !== today ? <Link href={href(today)} className="px-2 text-sm font-semibold text-[var(--color-base)] hover:underline">Today</Link> : null}
        </div>
        <div role="tablist" aria-label="Show" className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-[#e6e6e9]">
          {[['day', 'One day'], ['week', '7 days']].map(([k, l]) => <Link key={k} role="tab" aria-selected={range === k} href={href(date, k)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${range === k ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66] hover:text-[#1f1f1f]'}`}>{l}</Link>)}
        </div>
        <button type="button" onClick={() => setForm(true)} className={`${BTN.gold} ml-auto`}><CalendarPlus className="size-4" />New booking</button>
      </div>
      <div role="tablist" aria-label="Status" className="mt-3 flex flex-wrap gap-1.5">
        {STATUS.map(([k, l]) => { const n = list.filter((r) => inStatus(r, k)).length; return <button key={k} role="tab" aria-selected={status === k} onClick={() => setStatus(k)} className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ${status === k ? 'bg-[var(--color-base)] text-cream ring-[var(--color-base)]' : 'bg-white text-[#5f5f66] ring-[#e6e6e9] hover:text-[#1f1f1f]'}`}>{l} {n}</button>; })}
        {q ? <span className="ml-1 self-center text-sm text-[#5f5f66]">Matching “{q}”. <Link href={`/dashboard/host/bookings?${new URLSearchParams({ date, range })}`} className="font-semibold text-[var(--color-base)] underline">Show all</Link></span> : null}
      </div>

      {!shown.length ? <p className="mt-4 rounded-[12px] bg-white p-6 text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]">No bookings {range === 'week' ? 'in these 7 days' : `on ${pkLongDay(`${date}T12:00:00+05:00`)}`}{status !== 'all' ? ' with this status' : ''}.</p> : null}
      {days.map((d) => {
        const rows = shown.filter((r) => pkDay(r.startsAt) === d);
        return (
          <section key={d} className="mt-4 overflow-hidden rounded-[12px] bg-white ring-1 ring-[#e6e6e9]" aria-label={d}>
            <h2 className="flex items-baseline justify-between border-b border-[#f0f0f2] bg-[#fafafa] px-4 py-2.5"><span className="font-display text-lg text-[var(--color-base)]">{d}</span><span className="text-xs text-[#5f5f66]">{rows.length} bookings, {rows.filter((r) => !['cancelled', 'no_show'].includes(r.status)).reduce((x, r) => x + r.party, 0)} guests</span></h2>
            <ul className="divide-y divide-[#f0f0f2]">
              {rows.map((r) => (
                <li key={r.id} className="grid items-center gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[64px_minmax(0,1.4fr)_minmax(0,1fr)_auto] xl:grid-cols-[64px_minmax(0,1.4fr)_minmax(0,1fr)_200px_auto]">
                  <span className="font-display text-lg">{pkTime(r.startsAt)}</span>
                  <span className="min-w-0"><span className="block truncate font-semibold">{r.name} <span className="font-normal text-[#8e8e95]">#{r.no}</span></span><a href={`tel:${r.phone.replace(/[^0-9+]/g, '')}`} className="text-xs text-[var(--color-base)] hover:underline">{r.phone}</a>{r.occasion ? <span className="text-xs text-[#6b520e]"> · {r.occasion}</span> : null}{r.notes ? <span className="block truncate text-xs text-[#8e8e95]">{r.notes}</span> : null}</span>
                  <span className="text-sm text-[#3a3a3e]"><span className="inline-flex items-center gap-1"><Users className="size-3.5" />{r.party}</span> · Table {r.table}<span className="block text-xs text-[#8e8e95]">{r.area}, {CHANNEL[r.channel] ?? r.channel}</span></span>
                  <span className="hidden xl:block"><Pill s={bookingState(r, now)} /></span>
                  <span className="flex flex-wrap items-center justify-end gap-2"><span className="xl:hidden"><Pill s={bookingState(r, now)} /></span><BookingActions r={r} act={act} busy={busy} now={now} onPickTable={(x, kind) => setPick({ kind, r: x })} /></span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {form ? <BookingForm tables={tables} onClose={() => setForm(false)} onDone={(r) => { setForm(false); act('noop', async () => ({ ok: true }), `Booking ${r.no} saved for ${pkDay(r.startsAt)}, ${pkTime(r.startsAt)}`); }} /> : null}
      {pick ? <TablePicker title={pick.kind === 'move' ? `Move ${pick.r.name} to another table` : `Seat ${pick.r.name}`} tables={tables} reservations={list} party={pick.r.party} skipId={pick.r.id} current={pick.kind === 'move' ? pick.r.table : undefined} now={now} liveBusy={pick.r ? liveBusyFor(pick.kind, pick.r, now) : true} onPick={picked} onClose={() => setPick(null)} /> : null}
      {toast}
    </div>
  );
}
