'use client';
import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';

const km = (a, b) => {
  const R = 6371, dLat = ((b.lat - a.lat) * Math.PI) / 180, dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const pin = (label, cls, svg) =>
  `<div class="rider-pin ${cls}"><span class="rider-pin-dot">${svg}</span><span class="rider-pin-label">${label}</span></div>`;
const ICON = {
  kitchen: '<svg viewBox="0 0 256 256" width="14" height="14" fill="currentColor"><path d="M72 88V40a8 8 0 0 0-16 0v48a40 40 0 0 0 32 39.2V216a8 8 0 0 0 16 0v-88.8A40 40 0 0 0 136 88V40a8 8 0 0 0-16 0v48a24 24 0 0 1-16 22.6V40a8 8 0 0 0-16 0v70.6A24 24 0 0 1 72 88Zm136-48c-19 0-40 26-40 72 0 33 14 46 32 50v54a8 8 0 0 0 16 0V40a8 8 0 0 0-8 0Z"/></svg>',
  rider: '<svg viewBox="0 0 256 256" width="16" height="16" fill="currentColor"><path d="M208 136a40 40 0 1 0 40 40 40 40 0 0 0-40-40Zm0 64a24 24 0 1 1 24-24 24 24 0 0 1-24 24ZM48 136a40 40 0 1 0 40 40 40 40 0 0 0-40-40Zm0 64a24 24 0 1 1 24-24 24 24 0 0 1-24 24Zm136-112h-30.6l-20-40H104a8 8 0 0 0 0 16h20.1l12 24H96a8 8 0 0 0-7.2 4.4L64 142.1a8 8 0 1 0 14.4 7L101 104h43l15.2 30.4A56 56 0 0 0 152 176h-40a8 8 0 0 0 0 16h48a8 8 0 0 0 8-8 40 40 0 0 1 14.8-31L188 160a8 8 0 1 0 14.3-7.2L176 99.7V96h8a8 8 0 0 0 0-16Z"/></svg>',
  home: '<svg viewBox="0 0 256 256" width="14" height="14" fill="currentColor"><path d="M219 109 138 28a16 16 0 0 0-20 0l-81 81A16 16 0 0 0 32 120v96a16 16 0 0 0 16 16h48a8 8 0 0 0 8-8v-56h48v56a8 8 0 0 0 8 8h48a16 16 0 0 0 16-16v-96a16 16 0 0 0-5-11Z"/></svg>',
};

/**
 * Live delivery map, like Foodpanda: kitchen, rider and home on a real street map.
 * The rider moves every 5 seconds, from the GPS of the rider's phone.
 * Map tiles are OpenStreetMap's own free tiles (no key). Their rules: show the credit, and keep use light
 * (one restaurant's tracking pages is fine). A colour filter turns the light tiles dark to match the site.
 */
const LAHORE = [31.5, 74.35];
export function LiveRiderMap({ order, pin: phonePin, initial }) {
  const el = useRef(null);
  const map = useRef(null);
  const [view, setView] = useState(initial);

  // ask for the newest position every 5 seconds
  useEffect(() => {
    let stop = false;
    const load = async () => {
      if (document.hidden) return;
      try { const r = await fetch(`/api/track/${order}?p=${phonePin}`, { cache: 'no-store' }); if (r.ok && !stop) setView(await r.json()); } catch { /* keep last */ }
    };
    const t = setInterval(load, 5000);
    return () => { stop = true; clearInterval(t); };
  }, [order, phonePin]);

  // build the map once
  useEffect(() => {
    let dead = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (dead || !el.current || map.current) return;
      const m = L.map(el.current, { zoomControl: false, attributionControl: true, scrollWheelZoom: false });
      L.control.zoom({ position: 'bottomright' }).addTo(m);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }).addTo(m);
      const pts = [];
      const add = (p, html) => { if (!p) return; L.marker([p.lat, p.lng], { icon: L.divIcon({ html, className: '', iconSize: [0, 0] }), interactive: false }).addTo(m); pts.push([p.lat, p.lng]); };
      add(view.kitchen, pin('Kitchen', 'is-kitchen', ICON.kitchen));
      add(view.dropoff, pin('You', 'is-home', ICON.home));
      // two points or more: fit them all; one point (the guest's spot is not known yet): a street-level view around it
      if (pts.length > 1) m.fitBounds(L.latLngBounds(pts).pad(0.35)); else m.setView(pts[0] ?? LAHORE, pts.length ? 14 : 12);
      map.current = { m };
    })();
    return () => { dead = true; map.current?.m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // move the rider and the line to the newest position
  useEffect(() => {
    (async () => {
      const L = (await import('leaflet')).default;
      const cur = map.current;
      if (!cur) return;
      if (view.rider) {
        const ll = [view.rider.lat, view.rider.lng];
        const html = pin(view.riderName ?? 'Rider', `is-rider ${view.rider.fresh ? '' : 'is-stale'}`, ICON.rider);
        if (!cur.rider) cur.rider = L.marker(ll, { icon: L.divIcon({ html, className: '', iconSize: [0, 0] }), interactive: false, zIndexOffset: 1000 }).addTo(cur.m);
        else { cur.rider.setLatLng(ll); cur.rider.setIcon(L.divIcon({ html, className: '', iconSize: [0, 0] })); }
        const path = [view.kitchen, view.rider, view.dropoff].filter(Boolean).map((p) => [p.lat, p.lng]);
        if (!cur.line) cur.line = L.polyline(path, { color: '#d4af37', weight: 4, opacity: 0.9, dashArray: '1 8', lineCap: 'round' }).addTo(cur.m);
        else cur.line.setLatLngs(path);
      } else if (cur.rider) { cur.rider.remove(); cur.rider = undefined; cur.line?.remove(); cur.line = undefined; }
    })();
  }, [view]);

  const left = view.rider && view.dropoff ? km(view.rider, view.dropoff) : null;
  const mins = left !== null ? Math.max(1, Math.round((left / 22) * 60 + 2)) : null;
  const note = view.status === 'delivered' ? 'Delivered. Enjoy your dinner.'
    : view.rider ? (view.rider.fresh ? `${view.riderName ?? 'Your rider'} is ${left.toFixed(1)} km away, about ${mins} min${view.rider.simulated ? ' (sample ride)' : ''}` : 'Rider signal lost for a moment. The map updates when it is back.')
    : view.status === 'on_the_way' ? 'The rider is starting the trip. The map shows them in a moment.' : 'The rider appears on the map when the order leaves the kitchen.';

  return (
    <div className="relative isolate overflow-hidden rounded-[4px] border border-line">
      <div ref={el} role="img" aria-label="Live map with the kitchen, the rider and your address"
        className="h-[360px] w-full bg-[#1b0407] sm:h-[460px] [&_.leaflet-tile-pane]:[filter:invert(1)_hue-rotate(180deg)_brightness(.85)_contrast(.9)_saturate(.5)] [&_.leaflet-control-attribution]:!bg-night/80 [&_.leaflet-control-attribution]:!text-blush [&_.leaflet-control-attribution_a]:!text-gold-light" />
      <p aria-live="polite" className="absolute inset-x-3 top-3 z-[500] flex items-center gap-2 rounded-[4px] bg-night/90 px-3 py-2 text-sm text-cream backdrop-blur">
        <span className={`size-2 shrink-0 rounded-full ${view.rider?.fresh ? 'bg-live animate-pulse' : 'bg-mute'}`} />{note}
      </p>
    </div>
  );
}
