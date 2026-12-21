'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, MapPin, Moped, NavigationArrow, Phone, WarningCircle } from '@phosphor-icons/react';
import type { RiderOrder } from '@/lib/data/tracking';
import { deliveredAction, takeOrderAction } from '@/app/actions/rider';
import { rupees } from '@/lib/format';

const slug = (n: string) => n.replace(/\s+/g, '-');

/** One order the rider is carrying: shares the phone's GPS every 5 seconds while the trip is on. */
function Trip({ o, onDone }: { o: RiderOrder; onDone: () => void }) {
  const [on, setOn] = useState(false);
  const [info, setInfo] = useState<string>('Location is off. Start the trip to share it with the guest.');
  const [err, setErr] = useState<string | null>(null);
  const watch = useRef<number | null>(null);
  const lastSent = useRef(0);
  const [pending, start] = useTransition();

  const stop = () => { if (watch.current !== null) navigator.geolocation.clearWatch(watch.current); watch.current = null; setOn(false); };
  useEffect(() => stop, []);

  const begin = () => {
    if (!('geolocation' in navigator)) { setErr('This phone cannot share a location.'); return; }
    setErr(null); setOn(true); setInfo('Finding your position…');
    watch.current = navigator.geolocation.watchPosition(async (p) => {
      const now = Date.now();
      if (now - lastSent.current < 5000) return; // at most every 5 seconds, to save battery and data
      lastSent.current = now;
      const c = p.coords;
      try {
        const r = await fetch('/api/rider/location', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ order: slug(o.number), lat: c.latitude, lng: c.longitude, heading: c.heading, speed: c.speed, accuracy: c.accuracy }) });
        if (!r.ok) throw new Error((await r.json()).error ?? 'Could not send');
        setInfo(`Shared at ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}, accurate to ${Math.round(c.accuracy)} m`);
      } catch (e) { setErr(e instanceof Error ? e.message : 'Could not send the position. Check the internet.'); }
    }, (e) => { setErr(e.code === 1 ? 'Location is blocked. Allow location for this site in the phone settings.' : 'No GPS signal right now.'); }, { enableHighAccuracy: true, maximumAge: 3000, timeout: 20000 });
  };

  const maps = o.dropoff ? `https://www.google.com/maps/dir/?api=1&destination=${o.dropoff.lat},${o.dropoff.lng}&travelmode=driving`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${o.address ?? ''}, Lahore`)}&travelmode=driving`;

  return (
    <div className="space-y-3 border-t border-line pt-4">
      <div className="flex items-center gap-2 text-sm">
        <span className={`size-2.5 rounded-full ${on ? 'animate-pulse bg-live' : 'bg-mute'}`} />
        <span className={on ? 'text-cream' : 'text-blush'}>{on ? 'Sharing your location live' : 'Not sharing'}</span>
      </div>
      <p className="text-xs text-blush">{info}</p>
      {err ? <p role="alert" className="flex gap-1.5 text-xs text-rose"><WarningCircle className="size-4 shrink-0" />{err}</p> : null}
      <div className="grid grid-cols-2 gap-2">
        {on ? <button type="button" onClick={stop} className="btn btn-outline">Pause sharing</button>
          : <button type="button" onClick={begin} className="btn btn-gold"><Moped className="size-4" />Start the trip</button>}
        <a href={maps} target="_blank" rel="noreferrer" className="btn btn-outline"><NavigationArrow className="size-4" />Directions</a>
      </div>
      <button type="button" disabled={pending} onClick={() => start(async () => { const r = await deliveredAction(o.number); if (r.message) setErr(r.message); else { stop(); onDone(); } })}
        className="btn btn-maroon w-full border border-gold/40"><CheckCircle className="size-4" />{pending ? 'Saving…' : `Delivered${o.payment === 'cod' ? `, cash ${rupees(o.total)} taken` : ''}`}</button>
    </div>
  );
}

export function RiderConsole({ orders, name, sample }: { orders: RiderOrder[]; name: string; sample: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { const t = setInterval(() => router.refresh(), 30000); return () => clearInterval(t); }, [router]);
  const mine = orders.filter((o) => o.mine), open = orders.filter((o) => !o.mine);

  const card = (o: RiderOrder) => (
    <li key={o.number} className="rounded-[4px] border border-line bg-deep/70 p-4">
      <div className="flex items-start justify-between gap-3">
        <div><p className="font-semibold text-cream">Order {o.number}</p><p className="text-sm text-blush">{o.name}</p></div>
        <span className={`rounded-[2px] px-2 py-1 text-[0.6875rem] font-semibold ${o.payment === 'cod' ? 'bg-gold text-ink' : 'border border-line text-blush'}`}>{o.payment === 'cod' ? `Cash ${rupees(o.total)}` : o.paid ? 'Paid online' : 'Not paid yet'}</span>
      </div>
      <p className="mt-3 flex gap-2 text-sm text-cream"><MapPin className="size-4 shrink-0 text-gold" />{o.address ?? 'No address'}</p>
      {o.riderNote ? <p className="mt-1 pl-6 text-xs text-blush">{o.riderNote}</p> : null}
      <a href={`tel:${o.phone.replace(/\s/g, '')}`} className="mt-2 inline-flex items-center gap-2 pl-6 text-sm text-gold-light"><Phone className="size-4" />{o.phone}</a>
      <div className="mt-4">
        {o.mine ? <Trip o={o} onDone={() => router.refresh()} /> : (
          <button type="button" disabled={pending || (o.payment !== 'cod' && !o.paid)} onClick={() => start(async () => { const r = await takeOrderAction(o.number); setMsg(r.message ?? null); router.refresh(); })}
            className="btn btn-gold w-full disabled:opacity-50">{o.payment !== 'cod' && !o.paid ? 'Waiting for payment' : 'Take this order'}</button>
        )}
      </div>
    </li>
  );

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-gold">Ash Rasoi riders</p>
        <h1 className="mt-2 font-display text-[2.25rem] leading-tight text-cream">Salam, {name.split(' ')[0]}</h1>
        {sample ? <p className="mt-2 rounded-[4px] border border-dashed border-gold/60 p-3 text-xs text-blush">Sample mode: anyone signed in can try the rider app. With Supabase on, only staff with the role "rider" can use it.</p> : null}
      </div>
      {msg ? <p role="alert" className="text-sm text-rose">{msg}</p> : null}
      <section aria-labelledby="mine-title">
        <h2 id="mine-title" className="font-display text-2xl text-cream">On my bike</h2>
        {mine.length ? <ul className="mt-3 space-y-3">{mine.map(card)}</ul> : <p className="mt-2 text-sm text-blush">Nothing yet. Take an order below.</p>}
      </section>
      <section aria-labelledby="open-title">
        <h2 id="open-title" className="font-display text-2xl text-cream">Ready to take</h2>
        {open.length ? <ul className="mt-3 space-y-3">{open.map(card)}</ul> : <p className="mt-2 text-sm text-blush">No delivery orders waiting. This page checks again every 30 seconds.{sample ? '' : ' If you never see orders here, ask the manager to add you as a rider.'}</p>}
      </section>
    </div>
  );
}
