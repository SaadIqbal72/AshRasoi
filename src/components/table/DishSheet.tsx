'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, Fire, X } from '@phosphor-icons/react';
import { Stepper } from '@/components/cart/Stepper';
import { rupees } from '@/lib/format';
import type { TItem } from '@/lib/table/types';
import { useTable } from './TableProvider';

/** Bottom sheet for one dish: size, extras, how many. */
export function DishSheet({ item, onClose, onAdded, quantity = 1 }: { item: TItem; onClose: () => void; onAdded: (text: string) => void; quantity?: number }) {
  const { add, visit } = useTable();
  const [picked, setPicked] = useState<Record<string, string[]>>(() => Object.fromEntries(item.groups.map((g) => [g.id, g.required && g.options[0] ? [g.options[0].id] : []])));
  const [qty, setQty] = useState(Math.max(1, Math.min(20, quantity)));
  const box = useRef<HTMLDivElement>(null);
  const ids = Object.values(picked).flat();
  const unit = item.price + item.groups.flatMap((g) => g.options).filter((o) => ids.includes(o.id)).reduce((s, o) => s + o.priceChange, 0);
  const closed = visit.status === 'closed';

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = ''; prev?.focus(); };
  }, [onClose]);

  const toggle = (gid: string, oid: string, required: boolean) => setPicked((p) => ({ ...p, [gid]: required ? [oid] : p[gid].includes(oid) ? p[gid].filter((x) => x !== oid) : [...p[gid], oid] }));
  const spicy = useMemo(() => /spic|chilli|chili|hot/i.test(`${item.short} ${item.description}`), [item]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-labelledby="dish-name">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-night/70" />
      <div ref={box} tabIndex={-1} className="dropdown-panel relative max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[12px] bg-deep outline-none">
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image ?? '/images/menu/karahi.jpg'} alt="" className="aspect-[16/10] w-full object-cover" />
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-night/70 text-cream"><X className="size-5" /></button>
        </div>
        <div className="p-5">
          <h2 id="dish-name" className="font-display text-[1.75rem] leading-tight">{item.name}</h2>
          <p className="mt-2 text-sm text-blush">{item.description}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gold-light">
            <span className="inline-flex items-center gap-1.5"><Clock className="size-4" />About {item.minutes} min</span>
            {spicy ? <span className="inline-flex items-center gap-1.5"><Fire className="size-4" />Spicy, ask for mild</span> : null}
          </p>
          {item.groups.map((g) => (
            <fieldset key={g.id} className="mt-6">
              <legend className="flex w-full items-center justify-between text-sm font-semibold">{g.name}<span className="text-xs font-normal text-mute">{g.required ? 'Pick one' : 'Optional'}</span></legend>
              <div className="mt-2 divide-y divide-line rounded-[4px] border border-line">
                {g.options.map((o) => {
                  const on = picked[g.id]?.includes(o.id);
                  return (
                    <label key={o.id} className="flex min-h-12 cursor-pointer items-center gap-3 px-3.5 py-2.5 hover:bg-rail">
                      <input type={g.required ? 'radio' : 'checkbox'} name={g.id} checked={!!on} onChange={() => toggle(g.id, o.id, g.required)} className="peer sr-only" />
                      <span aria-hidden className={`grid size-5 shrink-0 place-items-center border peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold ${g.required ? 'rounded-full' : 'rounded-[2px]'} ${on ? 'border-gold bg-gold text-ink' : 'border-mute'}`}>{on ? <Check weight="bold" className="size-3" /> : null}</span>
                      <span className="flex-1 text-sm">{o.name}</span>
                      <span className="text-xs text-blush">{o.priceChange ? `+ ${rupees(o.priceChange)}` : g.required ? '' : 'Free'}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
        <div className="sticky bottom-0 flex items-center gap-3 border-t border-line bg-deep p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Stepper value={qty} onChange={setQty} min={1} label={item.name} size="lg" />
          <button type="button" disabled={!item.available || closed} onClick={() => { add(item.id, ids, qty); onAdded(`${qty} × ${item.name} added`); onClose(); }} className="btn btn-gold flex-1 disabled:opacity-50">
            {!item.available ? 'Sold out' : closed ? 'Visit closed' : `Add  ${rupees(unit * qty)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
