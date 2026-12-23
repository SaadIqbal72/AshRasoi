'use client';
import { useState } from 'react';
import { Select } from '@/dashboard/components/Select';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { Modal, rs } from '@/dashboard/waiter-and-cashier/components/ui';
import { pkClock, pkDate, pkTime } from '@/dashboard/lib/when';
import { eventSaveAction } from '@/dashboard/events/lib/actions';
import { AREAS, KINDS, STAGES } from '@/dashboard/events/lib/events';

const field = 'h-10 w-full rounded-[8px] border border-[#d5d5da] bg-white px-3 text-sm outline-none focus:border-[var(--color-base)]';
const labelCls = 'block text-xs font-semibold text-[#5f5f66]';

/** The form's values from an event, or from a website enquiry for a new one. */
function startValues(e, enquiry) {
  if (e) return {
    name: e.name, phone: e.phone, kind: e.kind, date: e.startsAt ? pkDate(e.startsAt) : '', time: e.startsAt ? pkClock(e.startsAt) : '20:00',
    hours: e.startsAt && e.endsAt ? Math.round(((new Date(e.endsAt) - new Date(e.startsAt)) / 3600_000) * 2) / 2 : 3, guests: e.guests ?? '', area: e.area ?? '',
    packageId: e.packageId ?? '', quote: e.quote ?? '', deposit: e.deposit || '', notes: e.notes ?? '', stage: e.stage,
  };
  const d = enquiry?.details ?? {};
  return {
    name: enquiry?.name ?? '', phone: enquiry?.phone ?? '', kind: KINDS.includes(d.type) ? d.type : 'Other', date: /^\d{4}-\d{2}-\d{2}$/.test(d.date ?? '') ? d.date : '', time: '20:00',
    hours: 3, guests: d.guests ?? '', area: '', packageId: '', quote: '', deposit: '', notes: enquiry?.message ?? '', stage: 'talking',
  };
}

/** Plan an event: who, when, how many, where, the price and the deposit, and how far it has got. */
export function EventEditor({ event, enquiry, packages, onClose, onSaved }) {
  const [v, setV] = useState(() => startValues(event, enquiry));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const left = v.quote === '' ? null : Math.max(0, Number(v.quote) - Number(v.deposit || 0));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await eventSaveAction(event?.id ?? null, event ? null : enquiry?.id ?? null, v);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onSaved(r.data);
  };
  return (
    <Modal onClose={onClose} label={event ? `Event ${event.no}` : 'New event'} wide>
      <form onSubmit={save} className="max-h-[90dvh] overflow-y-auto rounded-[16px] bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-2xl text-[var(--color-base)]">{event ? `${event.kind} for ${event.name}` : enquiry ? 'Plan this enquiry' : 'New event'}</h2>
          {event ? <span className="text-xs text-[#8e8e95]">Event {event.no}{event.startsAt ? `, ${pkTime(event.startsAt)}` : ''}</span> : null}
        </div>
        <fieldset className="mt-4">
          <legend className={labelCls}>Stage</legend>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {STAGES.map((s) => (
              <button key={s.key} type="button" aria-pressed={v.stage === s.key} onClick={() => setV((x) => ({ ...x, stage: s.key }))}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${v.stage === s.key ? 'bg-[var(--color-base)] text-cream ring-[var(--color-base)]' : 'bg-white ring-[#d5d5da] hover:ring-[var(--color-base)]'}`}>
                <span aria-hidden className={`size-2 rounded-full ${s.dot}`} />{s.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className={`${labelCls} lg:col-span-2`}>Guest name<input required minLength={2} maxLength={80} value={v.name} onChange={set('name')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Phone<input required type="tel" inputMode="tel" pattern="[0-9 +()\-]{7,20}" value={v.phone} onChange={set('phone')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Kind of event<Select value={v.kind} onChange={set('kind')} className={`${field} mt-1`}>{KINDS.map((k) => <option key={k}>{k}</option>)}</Select></label>
          <label className={labelCls}>Date<input type="date" value={v.date} onChange={set('date')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Starts at<input type="time" step={900} value={v.time} onChange={set('time')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Hours<input type="number" min={1} max={16} step={0.5} value={v.hours} onChange={set('hours')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Guests<input type="number" min={1} max={2000} value={v.guests} onChange={set('guests')} className={`${field} mt-1`} /></label>
          <label className={`${labelCls} lg:col-span-2`}>Where<input list="ev-areas" maxLength={60} value={v.area} onChange={set('area')} placeholder="Roof terrace, whole restaurant …" className={`${field} mt-1`} /><datalist id="ev-areas">{AREAS.map((a) => <option key={a} value={a} />)}</datalist></label>
          <label className={`${labelCls} lg:col-span-2`}>Package<Select value={v.packageId} onChange={set('packageId')} className={`${field} mt-1`}><option value="">No package</option>{packages.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></label>
          <label className={labelCls}>Quote (Rs)<input type="number" min={0} step={500} value={v.quote} onChange={set('quote')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Deposit taken (Rs)<input type="number" min={0} step={500} value={v.deposit} onChange={set('deposit')} className={`${field} mt-1`} /></label>
          <div className="rounded-[8px] bg-[#f5f5f6] px-3 py-2 lg:col-span-2"><span className={labelCls}>Still to pay</span><span className="font-display text-xl">{left == null ? '—' : rs(left)}</span>{v.guests && v.quote ? <span className="ml-2 text-xs text-[#5f5f66]">{rs(Number(v.quote) / Number(v.guests))} a guest</span> : null}</div>
          <label className={`${labelCls} sm:col-span-2 lg:col-span-4`}>Notes (menu, decoration, what they asked for)<textarea rows={3} maxLength={1000} value={v.notes} onChange={set('notes')} className="mt-1 w-full rounded-[8px] border border-[#d5d5da] px-3 py-2 text-sm outline-none focus:border-[var(--color-base)]" /></label>
        </div>
        {err ? <p role="alert" className="mt-3 rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          {event?.phone ? <a href={`tel:${event.phone.replace(/[^0-9+]/g, '')}`} className={`${BTN.line} mr-auto`}>Call {event.phone}</a> : null}
          <button type="button" onClick={onClose} className={BTN.line}>Close</button>
          <button disabled={busy} className={BTN.gold}>{busy ? 'Saving …' : event ? 'Save changes' : 'Save event'}</button>
        </div>
      </form>
    </Modal>
  );
}
