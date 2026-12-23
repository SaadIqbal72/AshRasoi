'use client';
import { useMemo, useState } from 'react';
import { Bell, BellRinging, CalendarPlus, Cake, Globe, NoteBlank, Phone, Plus, UserPlus, Users, X } from '@phosphor-icons/react';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { useAct, useLiveRefresh, useNow } from '@/dashboard/waiter-and-cashier/components/ui';
import { fromNow, pkTime } from '@/dashboard/lib/when';
import { messageDoneAction, bookingStepAction, waitStepAction } from '@/dashboard/host/lib/actions';
import { BookingActions, BookingForm, CHANNEL, Pill, TablePicker, WalkInForm, bookingState, isComing, liveBusyFor } from './HostBits';

const TABS = [['coming', 'Coming'], ['seated', 'Seated'], ['done', 'Finished']];
const inTab = (r, k) => (k === 'coming' ? isComing(r) : k === 'seated' ? r.status === 'seated' : ['completed', 'no_show', 'cancelled'].includes(r.status));
const CELL = { free: 'bg-white text-[#1f1f1f] ring-1 ring-[#d5d5da] hover:ring-[var(--color-base)]', seated: 'bg-[var(--color-base)] text-cream', soon: 'bg-[#fff1d1] text-[#855300] ring-1 ring-[#f3d48a]', bill: 'bg-[#e3f4eb] text-[#1c7549]' };

/** One booking: time, guest, party, table and the next step. */
export function BookingCard({ r, now, act, busy, onPickTable }) {
  const s = bookingState(r, now);
  return (
    <article className={`flex flex-col rounded-[12px] bg-white p-4 ring-1 ${s.tone === 'late' ? 'ring-2 ring-[#d92b20]' : 'ring-[#e6e6e9]'}`}>
      <header className="flex items-start gap-3">
        <span className="grid w-16 shrink-0 justify-items-center rounded-[10px] bg-[#f5f5f6] py-1.5"><span className="font-display text-lg leading-tight">{pkTime(r.startsAt).replace(/\s?[AP]M$/, '')}</span><span className="text-[10px] font-semibold text-[#8e8e95]">{pkTime(r.startsAt).slice(-2)}</span></span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{r.name}</p>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-[#5f5f66]"><span className="inline-flex items-center gap-1"><Users className="size-3.5" />{r.party}</span><span>Table {r.table}, {r.area}</span><span>#{r.no}</span><span>{CHANNEL[r.channel] ?? r.channel}</span></p>
        </div>
        <Pill s={s} />
      </header>
      {r.occasion || r.notes ? (
        <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
          {r.occasion ? <span className="inline-flex items-center gap-1 rounded-full bg-[#fbf3e1] px-2 py-0.5 font-semibold text-[#6b520e]"><Cake weight="fill" className="size-3.5" />{r.occasion}</span> : null}
          {r.notes ? <span className="inline-flex items-center gap-1 rounded-[6px] bg-[#f5f5f6] px-2 py-0.5 text-[#3a3a3e]"><NoteBlank className="size-3.5" />{r.notes}</span> : null}
        </p>
      ) : null}
      {r.status === 'confirmed' && r.tableBusy ? <p className="mt-2 rounded-[6px] bg-[#fff1d1] px-2.5 py-1.5 text-xs font-medium text-[#855300]">Table {r.table} is still in use. Seat them at another table, or wait until it is free.</p> : null}
      <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#e6e6e9] pt-3">
        <a href={`tel:${r.phone.replace(/[^0-9+]/g, '')}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-base)] hover:underline"><Phone className="size-4" />{r.phone}</a>
        <BookingActions r={r} act={act} busy={busy} now={now} onPickTable={onPickTable} />
      </footer>
    </article>
  );
}

/** Host stand: tonight's bookings, the waiting list and the tables. */
export function HostStand({ host, tables }) {
  useLiveRefresh(10000);
  const now = useNow(15000);
  const { act, busy, toast } = useAct();
  const [tab, setTab] = useState('coming');
  const [form, setForm] = useState(null); // 'book' | { walkIn: preset }
  const [pick, setPick] = useState(null); // { kind: 'move'|'seat'|'wait', r?, w? }
  const res = host.reservations;
  const list = useMemo(() => res.filter((r) => inTab(r, tab)), [res, tab]);
  const counts = Object.fromEntries(TABS.map(([k]) => [k, res.filter((r) => inTab(r, k)).length]));
  const waiting = host.waitlist.filter((w) => ['waiting', 'called'].includes(w.status));
  const seatedToday = host.waitlist.filter((w) => w.status === 'seated');
  const avgWait = seatedToday.length ? Math.round(seatedToday.reduce((x, w) => x + (new Date(w.doneAt) - new Date(w.addedAt)) / 60_000, 0) / seatedToday.length) : null;

  const cell = (t) => {
    if (t.sessionId) return t.billAsked ? 'bill' : 'seated';
    const soon = res.find((r) => r.table === t.number && isComing(r) && new Date(r.startsAt).getTime() - now < 90 * 60_000 && new Date(r.endsAt).getTime() > now);
    return soon ? 'soon' : 'free';
  };
  const picked = async (n) => {
    const p = pick;
    setPick(null);
    if (p.kind === 'wait') return act(`${p.w.id}:seated`, () => waitStepAction(p.w.id, 'seated', n), `${p.w.name} seated at table ${n}`);
    if (p.kind === 'seat') return act(`${p.r.id}:seated`, () => bookingStepAction(p.r.id, 'seated', { table: n }), `${p.r.name} seated at table ${n}`);
    return act(`${p.r.id}:move`, () => bookingStepAction(p.r.id, null, { table: n }), `Booking ${p.r.no} moved to table ${n}`);
  };

  return (
    <div className="grid gap-5 p-5 lg:p-6 2xl:grid-cols-[1fr_380px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Bookings" className="flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-[#e6e6e9]">
            {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${tab === k ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66] hover:text-[#1f1f1f]'}`}>{l}<span className={`rounded-full px-1.5 text-[11px] ${tab === k ? 'bg-gold text-ink' : 'bg-[#f0f0f2]'}`}>{counts[k]}</span></button>)}
          </div>
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={() => setForm({ walkIn: {} })} className={BTN.line}><UserPlus className="size-4" />Walk-in</button>
            <button type="button" onClick={() => setForm('book')} className={BTN.gold}><CalendarPlus className="size-4" />New booking</button>
          </div>
        </div>
        {list.length ? <div className="mt-4 grid gap-4 md:grid-cols-2">{list.map((r) => <BookingCard key={r.id} r={r} now={now} act={act} busy={busy} onPickTable={(x, kind) => setPick({ kind, r: x })} />)}</div>
          : <p className="mt-4 rounded-[12px] bg-white p-6 text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]">{tab === 'coming' ? 'No more bookings tonight. Take one with New booking.' : tab === 'seated' ? 'Nobody from a booking is seated yet.' : 'Nothing finished yet tonight.'}</p>}
      </div>

      <aside className="space-y-5">
        <section aria-labelledby="wl" className="rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9]">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="wl" className="font-display text-xl text-[var(--color-base)]">Waiting list</h2>
            <button type="button" onClick={() => setForm({ walkIn: {} })} className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--color-base)] hover:underline"><Plus weight="bold" className="size-3.5" />Add</button>
          </div>
          <p className="text-xs text-[#8e8e95]">{waiting.length ? `${waiting.length} waiting` : 'Nobody waiting'}{avgWait != null ? `, ${seatedToday.length} seated today after ${avgWait} min on average` : ''}</p>
          <ol className="mt-3 space-y-2.5">
            {waiting.map((w, i) => {
              const waited = Math.max(0, Math.round((now - new Date(w.addedAt).getTime()) / 60_000));
              const over = waited > w.quoted;
              return (
                <li key={w.id} className={`rounded-[10px] p-3 ring-1 ${w.status === 'called' ? 'bg-[#e3f4eb]/50 ring-[#bfe3cf]' : 'ring-[#e6e6e9]'}`}>
                  <div className="flex items-start gap-2.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#f0f0f2] text-xs font-bold">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{w.name} <span className="font-normal text-[#5f5f66]">· {w.party} {w.party === 1 ? 'guest' : 'guests'}</span></p>
                      <p className="text-xs"><span className={over ? 'font-semibold text-[#b82118]' : 'text-[#5f5f66]'}>Waiting {waited} min</span><span className="text-[#8e8e95]"> of {w.quoted} told</span>{w.status === 'called' ? <span className="ml-1 font-semibold text-[#1c7549]">· Called {fromNow(w.calledAt, now)}</span> : null}</p>
                      {w.note ? <p className="mt-0.5 truncate text-xs text-[#8e8e95]">{w.note}</p> : null}
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-9">
                    {w.phone ? <a href={`tel:${w.phone.replace(/[^0-9+]/g, '')}`} aria-label={`Call ${w.name}`} className="grid size-8 place-items-center rounded-[8px] ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]"><Phone className="size-4" /></a> : null}
                    <button type="button" disabled={busy === `${w.id}:called`} onClick={() => act(`${w.id}:called`, () => waitStepAction(w.id, w.status === 'called' ? 'waiting' : 'called'), w.status === 'called' ? 'Back to waiting' : `${w.name} called`)} className={`${BTN.line} h-8 px-2.5`}>{w.status === 'called' ? <><BellRinging weight="fill" className="size-4 text-[#1c7549]" />Called</> : <><Bell className="size-4" />Table ready</>}</button>
                    <button type="button" onClick={() => setPick({ kind: 'wait', w })} className={`${BTN.dark} h-8 px-2.5`}>Seat</button>
                    <button type="button" disabled={busy === `${w.id}:left`} onClick={() => act(`${w.id}:left`, () => waitStepAction(w.id, 'left'), `${w.name} left the list`)} aria-label={`${w.name} left`} title="They left" className="ml-auto grid size-8 place-items-center rounded-[8px] text-[#b82118] hover:bg-[#fdecea]"><X weight="bold" className="size-4" /></button>
                  </div>
                </li>
              );
            })}
          </ol>
          {host.web.length ? (
            <div className="mt-4 border-t border-dashed border-[#e6e6e9] pt-3">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#5f5f66]"><Globe className="size-3.5" />Asked on the website</h3>
              <ul className="mt-2 space-y-2">
                {host.web.map((m) => (
                  <li key={m.id} className="rounded-[10px] bg-[#f5f5f6] p-2.5 text-sm">
                    <p className="flex justify-between gap-2"><a href={`tel:${m.phone.replace(/[^0-9+]/g, '')}`} className="font-semibold text-[var(--color-base)] hover:underline">{m.name || m.phone}</a><span className="text-xs text-[#8e8e95]">{fromNow(m.at, now)}</span></p>
                    <p className="text-xs text-[#5f5f66]">{m.message}</p>
                    <div className="mt-2 flex gap-1.5">
                      <button type="button" onClick={() => setForm({ walkIn: { name: m.name, phone: m.phone, note: m.message, source: 'website', messageId: m.id } })} className={`${BTN.line} h-8 px-2.5`}>Add to list</button>
                      <button type="button" disabled={busy === `${m.id}:done`} onClick={() => act(`${m.id}:done`, () => messageDoneAction(m.id), 'Marked as called back')} className={`${BTN.red} h-8 px-2.5`}>Called back</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <section aria-labelledby="tb" className="rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9]">
          <div className="flex items-baseline justify-between"><h2 id="tb" className="font-display text-xl text-[var(--color-base)]">Tables</h2><span className="text-sm text-[#5f5f66]">{tables.filter((t) => !t.sessionId).length} of {tables.length} free</span></div>
          <ul className="mt-3 grid grid-cols-6 gap-1.5">
            {tables.map((t) => { const c = cell(t); return (
              <li key={t.number}>
                <button type="button" disabled={c !== 'free' && c !== 'soon'} onClick={() => setForm({ walkIn: { table: String(t.number) } })} title={`Table ${t.number}, ${t.seats} seats${c === 'soon' ? ', booked soon' : ''}`}
                  className={`grid aspect-square w-full place-items-center rounded-[8px] text-sm font-semibold disabled:cursor-default ${CELL[c]}`}>{t.number}</button>
              </li>
            ); })}
          </ul>
          <ul className="mt-3 grid grid-cols-2 gap-1.5 text-xs text-[#5f5f66]">{[['free', 'Free, tap to seat'], ['soon', 'Booked soon'], ['seated', 'Guests at table'], ['bill', 'Asked for the bill']].map(([k, l]) => <li key={k} className="flex items-center gap-1.5"><span className={`size-3 rounded-[3px] ${CELL[k]}`} />{l}</li>)}</ul>
        </section>
      </aside>

      {form === 'book' ? <BookingForm tables={tables} onClose={() => setForm(null)} onDone={(r) => { setForm(null); act('noop', async () => ({ ok: true }), `Booking ${r.no} saved for ${pkTime(r.startsAt)}`); }} /> : null}
      {form?.walkIn ? <WalkInForm tables={tables} reservations={res} now={now} preset={form.walkIn} onClose={() => setForm(null)} onDone={(w, seated) => { setForm(null); act('noop', async () => ({ ok: true }), seated ? `${w.name} seated at table ${w.table}` : `${w.name} added to the waiting list`); }} /> : null}
      {pick ? <TablePicker title={pick.kind === 'move' ? `Move ${pick.r.name} to another table` : `Seat ${pick.r?.name ?? pick.w.name}`} tables={tables} reservations={res} party={pick.r?.party ?? pick.w.party} skipId={pick.r?.id} current={pick.kind === 'move' ? pick.r.table : undefined} now={now} liveBusy={pick.r ? liveBusyFor(pick.kind, pick.r, now) : true} onPick={picked} onClose={() => setPick(null)} /> : null}
      {toast}
    </div>
  );
}
