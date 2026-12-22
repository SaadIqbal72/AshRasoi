'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MagnifyingGlass, Plus, Star } from '@phosphor-icons/react';
import { TablePage } from '@/components/table/TableShell';
import { DishSheet } from '@/components/table/DishSheet';
import { useTable } from '@/components/table/TableProvider';
import { rupees } from '@/lib/format';
import type { TItem } from '@/lib/table/types';

export default function TableMenu() {
  const { menu, add } = useTable();
  const [open, setOpen] = useState<TItem | null>(null);
  const [q, setQ] = useState('');
  const [toast, setToast] = useState('');
  const [active, setActive] = useState(menu.categories[0]?.id ?? '');
  const chips = useRef<HTMLDivElement>(null);

  // ?dish=… opens that dish (from the welcome screen or Bell)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('dish');
    const it = id ? menu.items.find((i) => i.id === id) : null;
    if (it) setOpen(it);
  }, [menu.items]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toast]);

  const groups = useMemo(() => {
    const words = q.trim().toLowerCase();
    return menu.categories.map((c) => ({ ...c, items: menu.items.filter((i) => i.categoryId === c.id && (!words || `${i.name} ${i.short}`.toLowerCase().includes(words))) })).filter((c) => c.items.length);
  }, [menu, q]);

  // keep the chip of the section in view highlighted
  useEffect(() => {
    const obs = new IntersectionObserver((es) => { const e = es.find((x) => x.isIntersecting); if (e) setActive(e.target.id.replace('cat-', '')); }, { rootMargin: '-140px 0px -60% 0px' });
    groups.forEach((g) => { const el = document.getElementById(`cat-${g.id}`); if (el) obs.observe(el); });
    return () => obs.disconnect();
  }, [groups]);
  useEffect(() => { chips.current?.querySelector(`[data-cat="${active}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }, [active]);

  const quick = (i: TItem) => { if (i.groups.some((g) => g.required && g.options.length > 1) || i.groups.some((g) => !g.required)) setOpen(i); else { add(i.id, i.groups.map((g) => g.options[0]?.id).filter(Boolean) as string[], 1); setToast(`${i.name} added`); } };

  return (
    <TablePage title="Menu" roomy>
      <div className="sticky top-16 z-20 -mx-4 border-b border-line bg-base/95 px-4 pb-3 pt-3 backdrop-blur">
        <label className="flex h-11 items-center gap-2.5 rounded-full border border-line bg-rail px-4 focus-within:border-gold">
          <MagnifyingGlass className="size-4 text-mute" aria-hidden /><span className="sr-only">Search the menu</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search karahi, naan, lassi" className="w-full bg-transparent text-sm outline-none placeholder:text-mute" />
        </label>
        <div ref={chips} className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {groups.map((g) => (
            <a key={g.id} data-cat={g.id} href={`#cat-${g.id}`} className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${active === g.id ? 'border-gold bg-gold text-ink' : 'border-line text-blush hover:border-gold'}`}>{g.name}</a>
          ))}
        </div>
      </div>
      {groups.length === 0 ? <p className="py-16 text-center text-sm text-blush">Nothing matches “{q}”. Try another word, or ask Bell.</p> : null}
      {groups.map((g) => (
        <section key={g.id} id={`cat-${g.id}`} className="scroll-mt-[150px] pt-6" aria-labelledby={`h-${g.id}`}>
          <h2 id={`h-${g.id}`} className="font-display text-[1.375rem]">{g.name}</h2>
          <ul className="mt-3 divide-y divide-line">
            {g.items.map((i) => (
              <li key={i.id} className={`flex gap-3 py-4 ${i.available ? '' : 'opacity-50'}`}>
                <button type="button" onClick={() => setOpen(i)} className="flex min-w-0 flex-1 gap-3 text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.image ?? '/images/menu/karahi.jpg'} alt="" className="size-20 shrink-0 rounded-[4px] object-cover" />
                  <span className="min-w-0">
                    <span className="block font-semibold">{i.name}</span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-blush">{i.short}</span>
                    <span className="mt-1.5 flex items-center gap-3 text-sm"><span className="font-semibold text-gold-light">{rupees(i.price)}</span>
                      {i.ratings > 0 ? <span className="inline-flex items-center gap-1 text-xs text-blush"><Star weight="fill" className="size-3.5 text-gold" />{i.rating.toFixed(1)}</span> : null}
                      {i.popular ? <span className="text-[0.6875rem] font-semibold text-gold">Loved</span> : null}
                      {!i.available ? <span className="text-[0.6875rem] font-semibold text-rose">Sold out</span> : null}
                    </span>
                  </span>
                </button>
                <button type="button" disabled={!i.available} onClick={() => quick(i)} aria-label={`Add ${i.name}`} className="grid size-10 shrink-0 self-center place-items-center rounded-full border border-gold text-gold hover:bg-gold hover:text-ink disabled:border-line disabled:text-mute"><Plus weight="bold" className="size-4" /></button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {open ? <DishSheet item={open} onClose={() => setOpen(null)} onAdded={setToast} /> : null}
      <p role="status" aria-live="polite" className={`fixed inset-x-0 top-20 z-40 mx-auto w-max rounded-full bg-cream px-4 py-2 text-sm font-semibold text-ink shadow-lg transition ${toast ? 'opacity-100' : 'pointer-events-none -translate-y-2 opacity-0'}`}>{toast}</p>
    </TablePage>
  );
}
