'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowsIn, ArrowsOut, SpeakerHigh, SpeakerSlash, SquaresFour } from '@/global/components/icons';
import { SERVICE, useAct, useLiveRefresh, useNow } from '@/dashboard/waiter-and-cashier/components/ui';
import { LANES, isOut, outAt } from '@/dashboard/kitchen/lib/kitchen';
import { Ticket } from './Ticket';

const FILTERS = [['all', 'All'], ['dine_in', SERVICE.dine_in[0]], ['pickup', SERVICE.pickup[0]], ['delivery', SERVICE.delivery[0]]];
const EMPTY = { start: 'No tickets waiting.', cooking: 'Nothing on the fire.', ready: 'Nothing waiting to go out.', served: 'Nothing served yet today.' };
const FRESH_MS = 30_000;

/** Two short notes, made in the browser, for a new ticket. */
function chime() {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    const c = new C();
    [[0, 880], [0.18, 1320]].forEach(([d, f]) => {
      const osc = c.createOscillator(), g = c.createGain();
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, c.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.25, c.currentTime + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d + 0.3);
      osc.connect(g).connect(c.destination);
      osc.start(c.currentTime + d);
      osc.stop(c.currentTime + d + 0.32);
    });
    setTimeout(() => c.close(), 800);
  } catch { /* no sound on this device */ }
}

/** Ticked dishes, kept on this device so a refresh does not lose them. Finished tickets are forgotten (not while searching, when the list is partial). */
function useTicks(orders, pruneOld) {
  const [ticks, setTicks] = useState({});
  useEffect(() => { try { setTicks(JSON.parse(localStorage.getItem('kds-ticks') ?? '{}')); } catch { /* start empty */ } }, []);
  const ids = orders.map((o) => o.id).join(',');
  const toggle = useCallback((orderId, itemId) => setTicks((prev) => {
    const keep = new Set(ids.split(','));
    const list = prev[orderId] ?? [];
    const next = Object.fromEntries(Object.entries({ ...prev, [orderId]: list.includes(itemId) ? list.filter((x) => x !== itemId) : [...list, itemId] }).filter(([k, v]) => (!pruneOld || keep.has(k)) && v.length));
    try { localStorage.setItem('kds-ticks', JSON.stringify(next)); } catch { /* private mode */ }
    return next;
  }), [ids, pruneOld]);
  return [ticks, toggle];
}

/** Tickets that arrived after the screen was opened get a gold ring for a while, and a sound when it is on. */
function useFresh(orders, sound) {
  const seen = useRef(null);
  const [fresh, setFresh] = useState({});
  const ids = orders.filter((o) => o.status === 'new' || o.status === 'accepted').map((o) => o.id).join(',');
  useEffect(() => {
    const list = ids ? ids.split(',') : [];
    if (!seen.current) { seen.current = new Set(list); return; }
    const added = list.filter((id) => !seen.current.has(id));
    list.forEach((id) => seen.current.add(id));
    if (!added.length) return;
    const t = Date.now();
    setFresh((f) => ({ ...f, ...Object.fromEntries(added.map((id) => [id, t])) }));
    if (sound) chime();
  }, [ids, sound]);
  return fresh;
}

/** Kitchen display: tickets in four lanes, oldest at the top; Served shows the newest first. */
export function KitchenBoard({ orders, q }) {
  useLiveRefresh(8000);
  const now = useNow(1000);
  const { act, busy, toast } = useAct();
  const [service, setService] = useState('all');
  const [sound, setSound] = useState(false);
  const [full, setFull] = useState(false);
  const active = orders.filter((o) => !isOut(o));
  const [ticks, toggleTick] = useTicks(active, !q);
  const fresh = useFresh(active, sound);

  useEffect(() => { setSound(localStorage.getItem('kds-sound') === 'on'); }, []);
  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', f);
    return () => document.removeEventListener('fullscreenchange', f);
  }, []);
  const flipSound = () => {
    const on = !sound;
    setSound(on);
    try { localStorage.setItem('kds-sound', on ? 'on' : 'off'); } catch { /* private mode */ }
    if (on) chime(); // so the cook hears what a new ticket sounds like
  };
  const flipFull = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {});

  const shown = orders.filter((o) => service === 'all' || o.service === service);
  const count = (k) => active.filter((o) => k === 'all' || o.service === k).length;
  const sortFor = (lane) => (a, b) => (lane === 'served' ? outAt(b).localeCompare(outAt(a)) : lane === 'ready'
    ? (a.events?.ready?.at ?? a.placedAt).localeCompare(b.events?.ready?.at ?? b.placedAt)
    : a.placedAt.localeCompare(b.placedAt));

  return (
    <div className="p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Type of order" className="flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-[#e6e6e9]">
          {FILTERS.map(([k, l]) => (
            <button key={k} role="tab" aria-selected={service === k} onClick={() => setService(k)} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${service === k ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66] hover:text-[#1f1f1f]'}`}>
              {k === 'all' ? <SquaresFour className="size-4" /> : null}{l}
              <span className={`rounded-full px-1.5 text-[11px] ${service === k ? 'bg-gold text-ink' : 'bg-[#f0f0f2]'}`}>{count(k)}</span>
            </button>
          ))}
        </div>
        {q ? <p className="text-sm text-[#5f5f66]">Showing “{q}”. <Link href="/dashboard/kitchen" className="font-semibold text-[var(--color-base)] underline">Show all</Link></p> : null}
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={flipSound} aria-pressed={sound} className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-white px-3 text-sm font-semibold ring-1 ring-[#e6e6e9] hover:ring-[#8e8e95]">
            {sound ? <SpeakerHigh weight="fill" className="size-4 text-[#1c7549]" /> : <SpeakerSlash className="size-4" />}{sound ? 'Sound on' : 'Sound off'}
          </button>
          <button type="button" onClick={flipFull} className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-white px-3 text-sm font-semibold ring-1 ring-[#e6e6e9] hover:ring-[#8e8e95]">
            {full ? <ArrowsIn className="size-4" /> : <ArrowsOut className="size-4" />}<span className="hidden sm:inline">{full ? 'Leave full screen' : 'Full screen'}</span>
          </button>
        </div>
      </div>

      <div className="mt-4 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
        {LANES.map((lane) => {
          const list = shown.filter(lane.has).sort(sortFor(lane.key));
          return (
            <section key={lane.key} aria-labelledby={`lane-${lane.key}`} className="min-w-0 rounded-[16px] bg-[#ebebee] p-3">
              <header className="flex items-center gap-2 px-1 pb-3">
                <span aria-hidden className={`size-2.5 rounded-full ${lane.dot}`} />
                <h2 id={`lane-${lane.key}`} className="whitespace-nowrap font-display text-xl text-[var(--color-base)]">{lane.title}</h2>
                <span className="rounded-full bg-white px-2 text-xs font-bold ring-1 ring-[#e6e6e9]">{list.length}</span>
                <span className="ml-auto hidden min-w-0 truncate text-xs text-[#8e8e95] sm:inline" title={lane.hint}>{lane.hint}</span>
              </header>
              {list.length ? (
                <ul className="space-y-3">
                  {list.map((o) => (
                    <li key={o.id}>
                      <Ticket o={o} now={now} ticked={ticks[o.id]} onTick={toggleTick} act={act} busy={busy} fresh={fresh[o.id] && now - fresh[o.id] < FRESH_MS} />
                    </li>
                  ))}
                </ul>
              ) : <p className="rounded-[12px] border-2 border-dashed border-[#d5d5da] p-6 text-center text-sm text-[#8e8e95]">{EMPTY[lane.key]}</p>}
            </section>
          );
        })}
      </div>
      {toast}
    </div>
  );
}
