'use client';
import { useState } from 'react';
import { CalendarBlank, Envelope, Phone, Plus, Users } from '@/global/components/icons';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { rs, useAct, useLiveRefresh, useNow } from '@/dashboard/waiter-and-cashier/components/ui';
import { fromNow, pkDay, pkTime } from '@/dashboard/lib/when';
import { enquiryDoneAction } from '@/dashboard/events/lib/actions';
import { STAGE, STAGE_TONE, balance } from '@/dashboard/events/lib/events';
import { EventEditor } from './EventEditor';

const COLUMNS = ['talking', 'quoted', 'booked'];

/** One event as a card. Tap to open it. */
export function EventCard({ e, onOpen, now }) {
  const left = balance(e);
  const soon = e.startsAt && new Date(e.startsAt).getTime() - now < 3 * 86_400_000 && new Date(e.startsAt).getTime() > now;
  return (
    <button type="button" onClick={onOpen} className={`block w-full rounded-[12px] bg-white p-4 text-left ring-1 hover:ring-[var(--color-base)] ${soon && e.stage === 'booked' ? 'ring-2 ring-gold' : 'ring-[#e6e6e9]'}`}>
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0"><span className="block truncate font-semibold">{e.name}</span><span className="text-xs text-[#8e8e95]">{e.kind} · #{e.no}</span></span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${STAGE_TONE[e.stage]}`}>{STAGE[e.stage]?.label}</span>
      </span>
      <span className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#3a3a3e]">
        <span className="inline-flex items-center gap-1"><CalendarBlank className="size-3.5" />{e.startsAt ? `${pkDay(e.startsAt)}, ${pkTime(e.startsAt)}` : 'No date yet'}</span>
        {e.guests ? <span className="inline-flex items-center gap-1"><Users className="size-3.5" />{e.guests}</span> : null}
        {e.area ? <span>{e.area}</span> : null}
      </span>
      {e.quote != null ? (
        <span className="mt-3 block">
          <span className="flex justify-between text-xs"><span className="text-[#5f5f66]">Quote <strong className="text-[#1f1f1f]">{rs(e.quote)}</strong></span><span className="text-[#5f5f66]">{left ? `${rs(left)} to pay` : 'Paid in full'}</span></span>
          <span aria-hidden className="mt-1 block h-1.5 rounded-full bg-[#f0f0f2]"><span className="chart-x block h-full rounded-full bg-[#1c7549]" style={{ width: `${e.quote ? Math.min(100, (e.deposit / e.quote) * 100) : 0}%` }} /></span>
        </span>
      ) : null}
    </button>
  );
}

/** Events: website enquiries, then talking, quote sent, booked. Done and lost ones from the last 30 days below. */
export function EventBoard({ data }) {
  useLiveRefresh(20000);
  const now = useNow(60000);
  const { act, busy, toast } = useAct();
  const [open, setOpen] = useState(null); // { event } | { enquiry } | { new: true }
  const by = (k) => data.events.filter((e) => e.stage === k).sort((a, b) => (a.startsAt ?? '9').localeCompare(b.startsAt ?? '9'));
  const closed = data.events.filter((e) => ['done', 'lost'].includes(e.stage));
  const saved = (e) => { setOpen(null); act('noop', async () => ({ ok: true }), `Event ${e.no} saved`); };

  return (
    <div className="p-5 lg:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[#5f5f66]">Tap an event to change it. Move it along as it gets closer: talking, quote sent, booked.</p>
        <button type="button" onClick={() => setOpen({ new: true })} className={BTN.gold}><Plus weight="bold" className="size-4" />New event</button>
      </div>
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-2 2xl:grid-cols-4">
        <section aria-labelledby="col-enq" className="rounded-[16px] bg-[#ebebee] p-3">
          <header className="flex items-center gap-2 px-1 pb-3"><span aria-hidden className="size-2.5 rounded-full bg-[#d92b20]" /><h2 id="col-enq" className="font-display text-xl text-[var(--color-base)]">New enquiries</h2><span className="rounded-full bg-white px-2 text-xs font-bold ring-1 ring-[#e6e6e9]">{data.enquiries.length}</span></header>
          {data.enquiries.length ? (
            <ul className="space-y-3">
              {data.enquiries.map((m) => { const d = m.details ?? {}; return (
                <li key={m.id} className="rounded-[12px] bg-white p-4 ring-1 ring-[#f9cfcb]">
                  <p className="flex items-start justify-between gap-2"><span className="min-w-0 truncate font-semibold">{m.name || 'Guest'}</span><span className="shrink-0 text-xs text-[#8e8e95]">{fromNow(m.at, now)}</span></p>
                  <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-[#3a3a3e]">{d.type ? <span>{d.type}</span> : null}{d.date ? <span>{pkDay(`${d.date}T12:00:00+05:00`)}</span> : null}{d.guests ? <span>{d.guests} guests</span> : null}{m.branch ? <span>{m.branch}</span> : null}</p>
                  {m.message ? <p className="mt-2 flex gap-1.5 rounded-[6px] bg-[#f5f5f6] px-2.5 py-1.5 text-xs text-[#3a3a3e]"><Envelope className="mt-px size-3.5 shrink-0" />{m.message}</p> : null}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <a href={`tel:${m.phone.replace(/[^0-9+]/g, '')}`} className={`${BTN.line} h-8 px-2.5`}><Phone className="size-4" />{m.phone}</a>
                    <button type="button" onClick={() => setOpen({ enquiry: m })} className={`${BTN.dark} h-8 px-2.5`}>Start planning</button>
                    <button type="button" disabled={busy === m.id} onClick={() => act(m.id, () => enquiryDoneAction(m.id), 'Enquiry closed')} className={`${BTN.red} h-8 px-2.5`}>Not an event</button>
                  </div>
                </li>
              ); })}
            </ul>
          ) : <p className="rounded-[12px] border-2 border-dashed border-[#d5d5da] p-6 text-center text-sm text-[#8e8e95]">No new enquiries from the website.</p>}
        </section>
        {COLUMNS.map((k) => { const list = by(k); return (
          <section key={k} aria-labelledby={`col-${k}`} className="rounded-[16px] bg-[#ebebee] p-3">
            <header className="flex items-center gap-2 px-1 pb-3"><span aria-hidden className={`size-2.5 rounded-full ${STAGE[k].dot}`} /><h2 id={`col-${k}`} className="font-display text-xl text-[var(--color-base)]">{STAGE[k].label}</h2><span className="rounded-full bg-white px-2 text-xs font-bold ring-1 ring-[#e6e6e9]">{list.length}</span><span className="ml-auto hidden text-xs text-[#8e8e95] sm:inline">{STAGE[k].hint}</span></header>
            {list.length ? <ul className="space-y-3">{list.map((e) => <li key={e.id}><EventCard e={e} now={now} onOpen={() => setOpen({ event: e })} /></li>)}</ul>
              : <p className="rounded-[12px] border-2 border-dashed border-[#d5d5da] p-6 text-center text-sm text-[#8e8e95]">Nothing here.</p>}
          </section>
        ); })}
      </div>
      {closed.length ? (
        <section aria-labelledby="closed" className="mt-5 rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9]">
          <h2 id="closed" className="font-display text-xl text-[var(--color-base)]">Done and lost, last 30 days</h2>
          <ul className="mt-3 divide-y divide-[#f0f0f2]">
            {closed.map((e) => (
              <li key={e.id}><button type="button" onClick={() => setOpen({ event: e })} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-left text-sm hover:bg-[#fafafa]">
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STAGE_TONE[e.stage]}`}>{STAGE[e.stage].label}</span>
                <span className="font-semibold">{e.name}</span><span className="text-[#5f5f66]">{e.kind}</span>
                <span className="text-[#5f5f66]">{e.startsAt ? pkDay(e.startsAt) : 'No date'}</span>
                <span className="ml-auto">{e.quote != null ? rs(e.quote) : ''}</span>
              </button></li>
            ))}
          </ul>
        </section>
      ) : null}
      {open ? <EventEditor event={open.event} enquiry={open.enquiry} packages={data.packages} onClose={() => setOpen(null)} onSaved={saved} /> : null}
      {toast}
    </div>
  );
}
