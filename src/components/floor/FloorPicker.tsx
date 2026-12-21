'use client';
import { useEffect, useRef, useState } from 'react';
import { CaretDown, Check, Stack } from '@phosphor-icons/react';
import type { DiningTable, Floor } from '@/types/domain';

type Props = { floors: Floor[]; tables: DiningTable[]; value: number; onChange: (level: number) => void };

export function FloorPicker({ floors, tables, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const free = (f: Floor) => tables.filter((t) => t.floorId === f.id && t.status === 'free').length;
  const cur = floors.find((f) => f.level === value) ?? floors[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-3 rounded-[4px] border bg-rail py-[7px] pl-[7px] pr-3.5 text-left shadow-lg ${open ? 'border-gold' : 'border-line hover:border-gold'}`}>
        <span className="grid size-9 place-items-center rounded-[4px] bg-gold text-ink"><Stack className="size-5" /></span>
        <span>
          <span className="block text-sm font-semibold text-cream">{cur.name}</span>
          <span className="block text-xs text-blush">{cur.seatCount} seats, {free(cur)} tables free</span>
        </span>
        <CaretDown className={`size-[18px] text-gold transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <ul role="listbox" aria-label="Floor" className="absolute left-0 top-full z-[1200] mt-2 w-[min(356px,calc(100vw-2.5rem))] space-y-0.5 rounded-[4px] border border-gold bg-rail p-1.5 shadow-2xl">
          {floors.map((f) => {
            const on = f.level === value;
            return (
              <li key={f.id} role="option" aria-selected={on}>
                <button type="button" onClick={() => { onChange(f.level); setOpen(false); }}
                  className={`flex w-full items-center gap-3.5 rounded-[2px] px-3 py-2.5 text-left ${on ? 'bg-raise' : 'hover:bg-raise/60'}`}>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-semibold ${on ? 'text-gold' : 'text-cream'}`}>{f.name}</span>
                    <span className="block truncate text-xs text-blush">{f.description}, {f.tableCount} tables</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-light"><span className="size-2 rounded-full bg-gold" />{free(f)} free</span>
                  <Check className={`size-[18px] text-gold ${on ? '' : 'invisible'}`} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
