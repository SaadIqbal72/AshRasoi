'use client';
import { useState } from 'react';
import { Select } from '@/dashboard/components/Select';
import { Armchair, CalendarCheck, CheckCircle, Clock, HourglassMedium, Prohibit, Users, Warning, XCircle } from '@/global/components/icons';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { Modal, Pill } from '@/dashboard/waiter-and-cashier/components/ui';
import { addDays, pkClock, pkDate, pkTime } from '@/dashboard/lib/when';
import { bookAction, bookingStepAction, waitAddAction } from '@/dashboard/host/lib/actions';

export const CHANNEL = { website: 'Website', mobile_app: 'App', chat_bell: 'Bell chat', whatsapp: 'WhatsApp', phone: 'Phone', walk_in: 'At the door' };
export const OCCASIONS = ['Birthday', 'Anniversary', 'Business', 'Family dinner', 'Date night', 'Other'];
const field = 'h-10 w-full rounded-[8px] border border-[#d5d5da] bg-white px-3 text-sm outline-none focus:border-[var(--color-base)]';
const labelCls = 'block text-xs font-semibold text-[#5f5f66]';

/** Where a booking stands right now, in plain words, with colour (same pill as orders). */
export function bookingState(r, now) {
  const start = new Date(r.startsAt).getTime();
  const mins = Math.round((start - now) / 60_000);
  if (r.status === 'pending') return { label: 'Not confirmed', tone: 'new', icon: Warning };
  if (r.status === 'seated') return { label: `Seated, table ${r.table}`, tone: 'green', icon: Armchair };
  if (r.status === 'completed') return { label: 'Left', tone: 'grey', icon: CheckCircle };
  if (r.status === 'no_show') return { label: 'No show', tone: 'grey', icon: XCircle };
  if (r.status === 'cancelled') return { label: 'Cancelled', tone: 'grey', icon: Prohibit };
  if (mins > 30) return { label: mins >= 90 ? `At ${pkTime(r.startsAt)}` : `In ${mins} min`, tone: 'grey', icon: CalendarCheck };
  if (mins > 0) return { label: `In ${mins} min`, tone: 'cooking', icon: Clock };
  if (-mins <= (r.hold ?? 15)) return { label: -mins < 1 ? 'Due now' : `${-mins} min late, held ${(r.hold ?? 15) + mins} more`, tone: 'late', icon: HourglassMedium };
  return { label: `${-mins} min late, hold is over`, tone: 'late', icon: Warning };
}
/** Moving a booking that starts hours from now: today's busy tables do not matter. */
export const liveBusyFor = (kind, r, now) => kind !== 'move' || new Date(r.startsAt).getTime() - now < 3 * 3600_000;
export const isComing = (r) => ['pending', 'confirmed'].includes(r.status);

/** Next half hour, for the time box of a new booking. */
function nextSlot() {
  const [h, m] = pkClock().split(':').map(Number);
  const t = h * 60 + m + 30 - ((m + 30) % 30);
  return t >= 24 * 60 ? { date: addDays(pkDate(), 1), time: '00:00' } : { date: pkDate(), time: `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}` };
}

/** Booked soon on this table (other than skipId)? For warnings in the pickers. */
function bookedSoon(tableNo, reservations, now, skipId) {
  return reservations.find((r) => r.id !== skipId && r.table === tableNo && isComing(r) && new Date(r.startsAt).getTime() - now < 150 * 60_000 && new Date(r.endsAt).getTime() > now);
}

/** Pick a table: grouped by floor, in-use tables cannot be picked (unless liveBusy is off, for bookings hours away), too small ones are greyed, soon-booked ones are flagged. */
export function TablePicker({ title, tables, reservations = [], party = 1, skipId, current, onPick, onClose, now, liveBusy = true }) {
  const floors = [...new Set(tables.map((t) => t.floor))];
  return (
    <Modal onClose={onClose} label={title} wide>
      <div className="max-h-[88dvh] overflow-y-auto rounded-[16px] bg-white p-5">
        <h2 className="font-display text-2xl text-[var(--color-base)]">{title}</h2>
        <p className="mt-1 text-sm text-[#5f5f66]">For {party} {party === 1 ? 'guest' : 'guests'}.{liveBusy ? ' Tables in use cannot be picked.' : ' The database checks the table is free at that time.'}</p>
        {floors.map((f) => (
          <section key={f} className="mt-4">
            <h3 className="text-xs font-semibold text-[#8e8e95]">{f}</h3>
            <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
              {tables.filter((t) => t.floor === f).map((t) => {
                const busy = liveBusy && !!t.sessionId && t.number !== current;
                const small = party > t.seats + 2;
                const soon = bookedSoon(t.number, reservations, now, skipId);
                const fit = !busy && !small && party <= t.seats && t.seats - party <= 2;
                return (
                  <li key={t.number}>
                    <button type="button" disabled={busy || small} onClick={() => onPick(t.number)}
                      className={`w-full rounded-[10px] p-2 text-left ring-1 transition-colors disabled:cursor-not-allowed ${t.number === current ? 'bg-[var(--color-base)] text-cream ring-[var(--color-base)]' : busy ? 'bg-[#f0f0f2] text-[#8e8e95] ring-[#e6e6e9]' : small ? 'bg-white text-[#b5b5bb] ring-[#efeff1]' : 'bg-white ring-[#d5d5da] hover:ring-[var(--color-base)]'}`}>
                      <span className="flex items-baseline justify-between"><span className="font-display text-xl leading-none">{t.number}</span><span className="inline-flex items-center gap-0.5 text-[11px]"><Users className="size-3" />{t.seats}</span></span>
                      <span className="mt-1 block truncate text-[11px]">{busy ? 'In use' : small ? 'Too small' : soon ? `Booked ${pkTime(soon.startsAt)}` : fit ? 'Good fit' : t.area}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Modal>
  );
}

/** Buttons for a booking's next step. Seating asks for a table only when the booked one is in use. */
export function BookingActions({ r, act, busy, now, onPickTable }) {
  const [sure, setSure] = useState(false);
  const go = (status, msg, change) => act(`${r.id}:${status ?? 'move'}`, () => bookingStepAction(r.id, status, change), msg);
  const b = (k) => busy === `${r.id}:${k}`;
  const late = now > new Date(r.startsAt).getTime();
  if (sure) return (
    <span className="flex items-center gap-2 text-sm"><span className="text-[#5f5f66]">Cancel this booking?</span>
      <button onClick={() => { setSure(false); go('cancelled', `Booking ${r.no} cancelled`); }} className={BTN.red}>Yes, cancel</button>
      <button onClick={() => setSure(false)} className={BTN.line}>No</button>
    </span>
  );
  if (r.status === 'pending') return <span className="flex flex-wrap gap-2"><button onClick={() => setSure(true)} className={BTN.red}>Cancel</button><button disabled={b('confirmed')} onClick={() => go('confirmed', `Booking ${r.no} confirmed`)} className={BTN.green}>Confirm</button></span>;
  if (r.status === 'confirmed') return (
    <span className="flex flex-wrap gap-2">
      {late ? <button disabled={b('no_show')} onClick={() => go('no_show', `${r.name} marked no show`)} className={BTN.red}>No show</button> : <button onClick={() => setSure(true)} className={BTN.red}>Cancel</button>}
      <button onClick={() => onPickTable(r, 'move')} className={BTN.line}>Move</button>
      <button disabled={b('seated')} onClick={() => (r.tableBusy ? onPickTable(r, 'seat') : go('seated', `${r.name} seated at table ${r.table}`))} className={BTN.dark}><Armchair weight="fill" className="size-4" />Seat</button>
    </span>
  );
  if (r.status === 'seated') return <button disabled={b('completed')} onClick={() => go('completed', `${r.name} left`)} className={BTN.line}>Guests left</button>;
  if (r.status === 'no_show') return <button disabled={b('confirmed')} onClick={() => go('confirmed', 'Booking back on')} className={BTN.line}>Undo no show</button>;
  return null;
}

/** New booking taken by staff. Times are Pakistan time. */
export function BookingForm({ tables, onClose, onDone }) {
  const slot = nextSlot();
  const [v, setV] = useState({ name: '', phone: '', party: 2, date: slot.date, time: slot.time, table: '', occasion: '', notes: '', channel: 'phone' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const fits = tables.filter((t) => Number(v.party) <= t.seats + 2).sort((a, b) => a.seats - b.seats || a.number - b.number);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await bookAction(v);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone(r.data);
  };
  return (
    <Modal onClose={onClose} label="New booking">
      <form onSubmit={submit} className="max-h-[90dvh] space-y-3 overflow-y-auto rounded-[16px] bg-white p-5">
        <h2 className="font-display text-2xl text-[var(--color-base)]">New booking</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelCls}>Guest name<input required minLength={2} maxLength={80} value={v.name} onChange={set('name')} className={`${field} mt-1`} autoFocus /></label>
          <label className={labelCls}>Phone<input required type="tel" inputMode="tel" pattern="[0-9 +()\-]{7,20}" value={v.phone} onChange={set('phone')} placeholder="0300 1234567" className={`${field} mt-1`} /></label>
          <label className={labelCls}>Guests<input required type="number" min={1} max={40} value={v.party} onChange={set('party')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Taken by<Select value={v.channel} onChange={set('channel')} className={`${field} mt-1`}><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option><option value="walk_in">At the door</option></Select></label>
          <label className={labelCls}>Date<input required type="date" min={pkDate()} value={v.date} onChange={set('date')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Time<input required type="time" step={900} value={v.time} onChange={set('time')} className={`${field} mt-1`} /></label>
          <label className={`${labelCls} sm:col-span-2`}>Table
            <Select required value={v.table} onChange={set('table')} className={`${field} mt-1`}>
              <option value="">Pick a table</option>
              {fits.map((t) => <option key={t.number} value={t.number}>Table {t.number}, {t.seats} seats, {t.area} ({t.floor})</option>)}
            </Select>
            <span className="mt-1 block font-normal text-[#8e8e95]">Only tables big enough are listed. The database checks it is free at that time.</span>
          </label>
          <label className={labelCls}>Occasion<Select value={v.occasion} onChange={set('occasion')} className={`${field} mt-1`}><option value="">None</option>{OCCASIONS.map((o) => <option key={o}>{o}</option>)}</Select></label>
          <label className={labelCls}>Notes<input maxLength={500} value={v.notes} onChange={set('notes')} placeholder="High chair, window seat …" className={`${field} mt-1`} /></label>
        </div>
        {err ? <p role="alert" className="rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
        <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={onClose} className={BTN.line}>Close</button><button disabled={busy} className={BTN.gold}>{busy ? 'Saving …' : 'Save booking'}</button></div>
      </form>
    </Modal>
  );
}

const WAITS = [0, 10, 15, 20, 30, 45];

/** Walk-in: put them on the waiting list, or seat them straight away at a free table. */
export function WalkInForm({ tables, reservations = [], now, preset = {}, onClose, onDone }) {
  const [v, setV] = useState({ name: '', phone: '', party: 2, quoted: 15, note: '', table: '', source: 'walk_in', ...preset });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const free = tables.filter((t) => !t.sessionId && Number(v.party) <= t.seats + 2).sort((a, b) => a.seats - b.seats || a.number - b.number);
  const submit = async (seat) => {
    setBusy(true); setErr('');
    const r = await waitAddAction({ ...v, table: seat ? v.table : '' });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone(r.data, seat);
  };
  return (
    <Modal onClose={onClose} label="Walk-in">
      <form onSubmit={(e) => { e.preventDefault(); submit(!!v.table); }} className="max-h-[90dvh] space-y-3 overflow-y-auto rounded-[16px] bg-white p-5">
        <h2 className="font-display text-2xl text-[var(--color-base)]">Walk-in</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelCls}>Name<input maxLength={80} value={v.name} onChange={set('name')} placeholder="Walk-in" className={`${field} mt-1`} autoFocus /></label>
          <label className={labelCls}>Phone (for a call when the table is ready)<input type="tel" inputMode="tel" pattern="[0-9 +()\-]{7,20}" value={v.phone} onChange={set('phone')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Guests<input required type="number" min={1} max={40} value={v.party} onChange={set('party')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Note<input maxLength={200} value={v.note} onChange={set('note')} placeholder="High chair, outside …" className={`${field} mt-1`} /></label>
        </div>
        <fieldset>
          <legend className={labelCls}>Wait we told them</legend>
          <div className="mt-1 flex flex-wrap gap-1.5">{WAITS.map((m) => <button key={m} type="button" aria-pressed={Number(v.quoted) === m} onClick={() => setV((x) => ({ ...x, quoted: m }))} className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${Number(v.quoted) === m ? 'bg-[var(--color-base)] text-cream ring-[var(--color-base)]' : 'bg-white ring-[#d5d5da] hover:ring-[var(--color-base)]'}`}>{m ? `${m} min` : 'No wait'}</button>)}</div>
        </fieldset>
        <label className={labelCls}>Seat them now at
          <Select value={v.table} onChange={set('table')} className={`${field} mt-1`}>
            <option value="">Not yet, put them on the waiting list</option>
            {free.map((t) => { const soon = bookedSoon(t.number, reservations, now); return <option key={t.number} value={t.number}>Table {t.number}, {t.seats} seats, {t.area}{soon ? `, booked at ${pkTime(soon.startsAt)}` : ''}</option>; })}
          </Select>
          {!free.length ? <span className="mt-1 block font-normal text-[#b82118]">No free table is big enough right now.</span> : null}
        </label>
        {err ? <p role="alert" className="rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={BTN.line}>Close</button>
          {v.table ? <button disabled={busy} className={BTN.dark}><Armchair weight="fill" className="size-4" />Seat at table {v.table}</button>
            : <button disabled={busy} className={BTN.gold}>Add to waiting list</button>}
        </div>
      </form>
    </Modal>
  );
}

export { Pill };
