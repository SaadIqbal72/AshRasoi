'use client';
import { useEffect, useRef, useState } from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';
import type { DiningTable, Floor } from '@/types/domain';

type Props = { floors: Floor[]; tables: DiningTable[]; value: number; onChange: (level: number) => void };

const badge = (level: number) => (level === 0 ? 'G' : String(level));

/** Floor switcher on the map: Ground, First, Second, each with how many tables are free right now. */
export function FloorPicker({ floors, tables, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const count = (f: Floor, s: DiningTable['status']) => tables.filter((t) => t.floorId === f.id && t.status === s).length;
  const total = (f: Floor) => tables.filter((t) => t.floorId === f.id).length || f.tableCount;
  const cur = floors.find((f) => f.level === value) ?? floors[0];

  useEffect(() => {
    if (!open) return;
    setHi(Math.max(0, floors.findIndex((f) => f.level === value)));
    const close = (e: MouseEvent | TouchEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close); document.addEventListener('touchstart', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('touchstart', close); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (f: Floor) => { onChange(f.level); setOpen(false); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!open) setOpen(true); else setHi((h) => (h + (e.key === 'ArrowDown' ? 1 : -1) + floors.length) % floors.length); }
    else if ((e.key === 'Enter' || e.key === ' ') && open) { e.preventDefault(); pick(floors[hi]); }
  };

  return (
    <div ref={box} className="relative" onKeyDown={key}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-3 rounded-[6px] border bg-[#2f080d]/95 py-2 pl-2 pr-4 text-left shadow-[0_12px_30px_-10px_rgb(0_0_0/.7)] backdrop-blur transition-colors ${open ? 'border-gold' : 'border-gold/40 hover:border-gold'}`}>
        <span className="grid size-10 place-items-center rounded-[4px] bg-gradient-to-br from-gold-light to-gold font-display text-lg font-bold text-ink">{badge(cur.level)}</span>
        <span>
          <span className="block text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-gold">Floor</span>
          <span className="block text-sm font-semibold text-cream">{cur.name}</span>
        </span>
        <span className="ml-2 hidden rounded-full bg-gold/15 px-2.5 py-1 text-xs font-bold text-gold-light sm:inline">{count(cur, 'free')} free</span>
        <CaretDown weight="bold" className={`size-4 text-gold transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <ul role="listbox" aria-label="Floor" className="dropdown-panel absolute left-0 top-full z-50 mt-2 w-[min(380px,calc(100vw-2.5rem))] space-y-1 rounded-[8px] border border-gold/60 bg-[#2f080d] p-2 shadow-[0_24px_50px_-12px_rgb(0_0_0/.8)]">
          {floors.map((f, i) => {
            const on = f.level === value, free = count(f, 'free'), reserved = count(f, 'reserved'), all = total(f);
            const pct = all ? Math.round((free / all) * 100) : 0;
            return (
              <li key={f.id} role="option" aria-selected={on} onMouseEnter={() => setHi(i)} onClick={() => pick(f)}
                className={`flex items-center gap-3.5 rounded-[6px] border p-3 transition-colors ${on ? 'border-gold/70 bg-raise' : i === hi ? 'border-line bg-raise/60' : 'border-transparent'}`}>
                <span className={`grid size-11 shrink-0 place-items-center rounded-[6px] font-display text-xl font-bold ${on ? 'bg-gradient-to-br from-gold-light to-gold text-ink' : 'border border-gold/50 text-gold'}`}>{badge(f.level)}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`text-sm font-semibold ${on ? 'text-gold-light' : 'text-cream'}`}>{f.name}</span>
                    <span className="text-xs font-bold text-gold-light">{free} free</span>
                  </span>
                  <span className="block truncate text-xs text-blush">{f.description}, {f.seatCount} seats</span>
                  <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-night/80"><span className="block h-full rounded-full bg-gradient-to-r from-gold to-gold-light" style={{ width: `${pct}%` }} /></span>
                  <span className="mt-1 block text-[0.6875rem] text-mute">{free} of {all} tables free{reserved ? `, ${reserved} reserved` : ''}</span>
                </span>
                <Check weight="bold" className={`size-4 shrink-0 text-gold ${on ? '' : 'invisible'}`} />
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
