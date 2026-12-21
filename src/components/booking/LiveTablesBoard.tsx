'use client';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Armchair, CalendarBlank, Eye, Minus, Plus, Stack, Wheelchair, Leaf, Couch } from '@phosphor-icons/react';
import type { LiveSnapshot, DiningTable } from '@/types/domain';
import { FloorPicker } from '@/components/floor/FloorPicker';
import { TIMES, FULL_TIMES, shortTime, tableFeatures } from '@/lib/booking';
import { useLiveSnapshot } from '@/components/floor/useLiveSnapshot';

const FloorMap3D = dynamic(() => import('@/components/floor/FloorMap3D').then((m) => m.FloorMap3D), {
  ssr: false, loading: () => <div className="grid h-full place-items-center text-sm text-mute">Loading the dining room…</div>,
});

const FEATURE_ICON: Record<string, typeof Couch> = { 'Sofa seats': Couch, 'Open air': Leaf, 'Quiet side': Armchair };

export function LiveTablesBoard({ live: first, initialTable, initialTime, dateText, signedIn, branch }: { live: LiveSnapshot; initialTable?: number; initialTime?: string; dateText: string; signedIn: boolean; branch?: string }) {
  const live = useLiveSnapshot(first, branch);
  const router = useRouter();
  const start = live.tables.find((t) => t.number === initialTable && t.status === 'free') ?? live.tables.find((t) => t.status === 'free');
  const levelOf = (t?: DiningTable) => live.floors.find((f) => f.id === t?.floorId)?.level ?? 0;
  const [level, setLevel] = useState<number>(levelOf(start));
  const [selected, setSelected] = useState<number | null>(start?.number ?? null);
  const [guests, setGuests] = useState(Math.min(start?.seats ?? 2, 6));
  const [time, setTime] = useState(initialTime && TIMES.includes(initialTime) ? initialTime : '8:30 PM');
  const [note, setNote] = useState<string | null>(null);

  const floor = live.floors.find((f) => f.level === level) ?? live.floors[0];
  const tables = useMemo(() => live.tables.filter((t) => t.floorId === floor.id), [live.tables, floor.id]);
  const table = live.tables.find((t) => t.number === selected) ?? null;
  const tableLevel = levelOf(table ?? undefined);

  const pick = (n: number) => {
    const t = live.tables.find((x) => x.number === n);
    if (!t) return;
    if (t.status === 'reserved') { setNote(`Table ${n} is reserved for ${t.reservedFor}. Please pick a gold table.`); return; }
    if (t.status === 'seated') { setNote(`Guests are at table ${n} right now. Gold tables are free.`); return; }
    setNote(t.status === 'soon' ? `Table ${n} opens in about ${t.freeInMinutes} minutes. You can still book it for later.` : null);
    setSelected(n); setGuests((g) => Math.min(Math.max(g, 1), t.seats));
  };
  const reserve = () => {
    if (!table) return;
    if (FULL_TIMES.includes(time)) { router.push(`/live-tables/full?time=${encodeURIComponent(time)}`); return; }
    router.push(`/live-tables/book?table=${table.number}&guests=${guests}&time=${encodeURIComponent(time)}`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="min-w-0">
        <div className="flex flex-col gap-3 text-xs text-blush sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2"><Stack className="size-4 text-gold" />Choose a floor on the map, then tap a gold table.</p>
          <ul className="flex flex-wrap gap-4" aria-label="What the colours mean">
            <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-gold" />Free</li>
            <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-cream" />Reserved</li>
            <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full border border-gold" />Free soon</li>
            <li className="flex items-center gap-1.5"><span className="size-2.5 rounded-full border border-mute bg-ink" />Seated</li>
          </ul>
        </div>
        <div className="relative isolate mt-4 overflow-hidden rounded-[4px] border border-line">
          <div className="absolute left-3 top-3 z-[1150]"><FloorPicker floors={live.floors} tables={live.tables} value={level} onChange={(l) => { setLevel(l); setNote(null); }} /></div>
          <FloorMap3D level={floor.level} tables={tables} selected={selected} onSelect={pick} className="h-[460px] sm:h-[520px] lg:h-[560px]" />
        </div>
        <p aria-live="polite" className={`mt-3 text-sm ${note ? 'text-rose' : 'text-blush'} flex items-center gap-2`}>
          {note ?? <><Eye className="size-4 text-gold" />Guests appear as simple figures. We never show names or bills.</>}
        </p>
      </div>

      <aside aria-label="Book this table" className="self-start overflow-hidden rounded-[4px] border border-line bg-deep/70 lg:sticky lg:top-28">
        {table ? (
          <>
            <div className="relative h-40"><Image src="/images/pages/table-view.jpg" alt={`The view from table ${table.number}`} fill sizes="300px" className="object-cover" /></div>
            <div className="space-y-4 p-4">
              <div>
                <div className="flex items-start justify-between"><h2 className="font-display text-[1.625rem] leading-none text-cream">Table {table.number}</h2>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-light"><span className={`size-2 rounded-full ${table.status === 'free' ? 'bg-gold' : 'border border-gold'}`} />{table.status === 'free' ? 'Free' : `Free in ${table.freeInMinutes} min`}</span></div>
                <p className="mt-1 text-xs text-blush">{live.floors.find((f) => f.id === table.floorId)?.name}, {table.area.toLowerCase()}</p>
                <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[0.6875rem] text-blush">
                  <li className="flex items-center gap-1"><Armchair className="size-3.5 text-gold" />{table.seats} seats</li>
                  {tableFeatures(table.area, tableLevel).map((f) => { const I = FEATURE_ICON[f] ?? Wheelchair; return <li key={f} className="flex items-center gap-1"><I className="size-3.5 text-gold" />{f}</li>; })}
                </ul>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-4">
                <span className="text-sm text-cream">Guests</span>
                <div className="flex items-center gap-3">
                  <button type="button" aria-label="Fewer guests" disabled={guests <= 1} onClick={() => setGuests(guests - 1)} className="grid size-8 place-items-center rounded-[2px] border border-line disabled:opacity-40"><Minus className="size-3.5" /></button>
                  <span aria-live="polite" className="w-4 text-center font-semibold">{guests}</span>
                  <button type="button" aria-label="More guests" disabled={guests >= table.seats} onClick={() => setGuests(guests + 1)} className="grid size-8 place-items-center rounded-[2px] border border-line disabled:opacity-40"><Plus className="size-3.5" /></button>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between text-sm"><span className="text-cream">Tonight</span><span className="flex items-center gap-1.5 text-xs text-blush">{dateText}<CalendarBlank className="size-4 text-gold" /></span></div>
                <div role="radiogroup" aria-label="Time" className="mt-3 grid grid-cols-3 gap-2">
                  {TIMES.map((t) => {
                    const full = FULL_TIMES.includes(t);
                    return <button key={t} type="button" role="radio" aria-checked={time === t} onClick={() => setTime(t)}
                      className={`h-9 rounded-[2px] border text-xs font-semibold ${time === t ? 'border-gold bg-gold text-ink' : 'border-line text-cream hover:border-gold'} ${full && time !== t ? 'text-mute line-through decoration-mute' : ''}`}
                      aria-label={full ? `${t}, full` : t}>{shortTime(t)}</button>;
                  })}
                </div>
              </div>
              <button type="button" onClick={reserve} className="btn btn-gold w-full">{signedIn ? `Reserve table ${table.number}` : `Sign in to reserve table ${table.number}`}</button>
              <p className="text-center text-[0.6875rem] text-mute">{signedIn ? 'No payment now. We hold the table for 15 minutes.' : 'Booking needs an account, so the table is saved under your name.'}</p>
            </div>
          </>
        ) : (
          <div className="p-6 text-center"><p className="font-display text-2xl text-cream">Pick a table</p><p className="mt-2 text-sm text-blush">Tap a gold table on the map to book it.</p></div>
        )}
      </aside>
    </div>
  );
}
