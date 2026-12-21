'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Armchair, ArrowRight, Clock, Users } from '@phosphor-icons/react';
import type { LiveSnapshot } from '@/types/domain';
import { FloorPicker } from './FloorPicker';

// three.js only runs in the browser
const FloorMap3D = dynamic(() => import('./FloorMap3D').then((m) => m.FloorMap3D), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-mute">Loading the dining room…</div>,
});

const TIMES = ['7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM'];

export function LiveFloorMap({ live, initialTable = 15 }: { live: LiveSnapshot; initialTable?: number }) {
  const start = live.tables.find((t) => t.number === initialTable);
  const [level, setLevel] = useState<number>(start ? live.floors.find((f) => f.id === start.floorId)?.level ?? 0 : 0);
  const [selected, setSelected] = useState<number | null>(start?.status === 'free' ? initialTable : null);
  const [guests, setGuests] = useState(start?.seats ?? 4);
  const [time, setTime] = useState('8:30 PM');
  const [note, setNote] = useState<string | null>(null);

  const floor = live.floors.find((f) => f.level === level) ?? live.floors[0];
  const tables = useMemo(() => live.tables.filter((t) => t.floorId === floor.id), [live.tables, floor.id]);
  const table = live.tables.find((t) => t.number === selected) ?? null;

  const pick = (n: number) => {
    const t = live.tables.find((x) => x.number === n);
    if (!t) return;
    if (t.status === 'reserved') { setNote(`Table ${n} is reserved for ${t.reservedFor}. Please pick a gold table.`); return; }
    setNote(null);
    setSelected(n);
    setGuests((g) => Math.min(g, t.seats));
  };
  const changeFloor = (l: number) => { setLevel(l); setNote(null); };
  const reserveHref = table ? `/live-tables/book?table=${table.number}&guests=${guests}&time=${encodeURIComponent(time)}` : '/live-tables';

  return (
    <div>
      <div className="relative">
        <div className="absolute left-0 top-0 z-[1150] p-3 lg:left-[max(0px,calc((100%-75rem)/2))] lg:p-0 lg:pt-6">
          <FloorPicker floors={live.floors} tables={live.tables} value={level} onChange={changeFloor} />
        </div>
        <FloorMap3D level={floor.level} tables={tables} selected={selected} onSelect={pick}
          className="h-[560px] sm:h-[620px] lg:h-[min(828px,57.5vw)]" />
      </div>

      <div className="site-container mt-6 space-y-6 lg:mt-7">
        <p aria-live="polite" className={`text-sm text-rose ${note ? '' : 'sr-only'}`}>{note ?? ''}</p>
        <form action={reserveHref} className="grid gap-4 rounded-[4px] border border-line bg-base p-4 lg:flex lg:items-center lg:gap-0 lg:p-4 lg:pl-0"
          onSubmit={(e) => { e.preventDefault(); window.location.href = reserveHref; }}>
          <div className="lg:px-6"><p className="font-display text-2xl text-cream">{table ? `Table ${table.number}` : 'Pick a table'}</p></div>
          <Field icon={<Armchair className="size-5" />} label="Seats">
            <span className="text-[1rem] font-semibold">{table ? `${table.seats}, ${table.area.toLowerCase()}` : 'Tap a gold table on the map'}</span>
          </Field>
          <Field icon={<Users className="size-5" />} label="Guests">
            <select value={guests} onChange={(e) => setGuests(+e.target.value)} disabled={!table} aria-label="Guests"
              className="w-full appearance-none bg-transparent text-[1rem] font-semibold text-cream outline-none">
              {Array.from({ length: Math.max(table?.seats ?? 8, 1) }, (_, i) => i + 1).map((n) => <option key={n} value={n} className="bg-rail">{n} {n === 1 ? 'guest' : 'guests'}</option>)}
            </select>
          </Field>
          <Field icon={<Clock className="size-5" />} label="Time">
            <select value={time} onChange={(e) => setTime(e.target.value)} aria-label="Time"
              className="w-full appearance-none bg-transparent text-[1rem] font-semibold text-cream outline-none">
              {TIMES.map((t) => <option key={t} value={t} className="bg-rail">Tonight, {t}</option>)}
            </select>
          </Field>
          <button type="submit" disabled={!table} className="btn btn-gold disabled:opacity-50 lg:ml-2">{table ? `Reserve table ${table.number}` : 'Reserve a table'}</button>
        </form>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-blush" aria-label="Map key">
            <li className="flex items-center gap-2"><span className="size-3.5 rounded-full bg-gold" />Free</li>
            <li className="flex items-center gap-2"><span className="size-3.5 rounded-full border border-gold bg-cream" />Reserved</li>
            <li className="flex items-center gap-2"><span className="size-3.5 rounded-full border border-gold" />Free soon</li>
            <li className="flex items-center gap-2"><span className="size-3.5 rounded-full border border-mute bg-night" />Seated</li>
          </ul>
          <Link href="/live-tables" className="link-caps">Open the full map <ArrowRight className="size-4" /></Link>
        </div>
      </div>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-3 border-line lg:border-l lg:px-6">
      <span className="text-gold">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-mute">{label}</span>
        {children}
      </span>
    </label>
  );
}
