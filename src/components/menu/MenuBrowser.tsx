'use client';
import { useMemo, useState } from 'react';
import { MagnifyingGlass } from '@phosphor-icons/react';
import type { MenuCategory, MenuItem, ServiceMode } from '@/types/domain';
import { DishCard } from './DishCard';
import { CartBar } from '@/components/cart/CartBar';
import { useCart } from '@/components/cart/CartProvider';

const MODES: { value: ServiceMode; label: string }[] = [{ value: 'dine_in', label: 'Dine in' }, { value: 'pickup', label: 'Pickup' }, { value: 'delivery', label: 'Delivery' }];

export function MenuBrowser({ categories, items }: { categories: MenuCategory[]; items: MenuItem[] }) {
  const c = useCart();
  const [cat, setCat] = useState(categories[0].id);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s) return items.filter((m) => `${m.name} ${m.description}`.toLowerCase().includes(s));
    return items.filter((m) => m.categoryIds.includes(cat));
  }, [items, cat, q]);

  return (
    <div>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-4">
          <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">Order from<span className="block italic text-gold-light">the fire</span></h1>
          <p className="text-blush">Eat here, pick up or get it at your door.</p>
        </div>
        <div className="flex flex-col gap-3 lg:w-[400px] lg:items-end">
          <div role="radiogroup" aria-label="How do you want it?" className="flex gap-2">
            {MODES.map((m) => <button key={m.value} type="button" role="radio" aria-checked={c.mode === m.value} onClick={() => c.setMode(m.value)} className="chip">{m.label}</button>)}
          </div>
          <label className="flex h-12 w-full items-center gap-3 rounded-[2px] border border-line bg-rail/70 px-4 focus-within:border-gold">
            <MagnifyingGlass className="size-5 text-gold" />
            <span className="sr-only">Find a dish</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a dish" className="w-full bg-transparent text-sm text-cream outline-none placeholder:text-mute" />
          </label>
        </div>
      </div>

      <nav aria-label="Menu sections" className="scrollbar-none -mx-5 mt-10 overflow-x-auto border-b border-line px-5 lg:mx-0 lg:px-0">
        <ul className="flex gap-8">
          {categories.map((x) => (
            <li key={x.id}>
              <button type="button" aria-current={!q && cat === x.id ? 'true' : undefined} onClick={() => { setCat(x.id); setQ(''); }}
                className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm ${!q && cat === x.id ? 'border-gold text-gold' : 'border-transparent text-blush hover:text-cream'}`}>{x.label}</button>
            </li>
          ))}
        </ul>
      </nav>

      {q ? <p className="mt-6 text-sm text-blush">{list.length} {list.length === 1 ? 'dish' : 'dishes'} for “{q}”</p> : null}
      {list.length ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {list.map((m, i) => <li key={m.slug}><DishCard item={m} priority={i < 3} /></li>)}
        </ul>
      ) : (
        <div className="mt-10 rounded-[4px] border border-line p-10 text-center">
          <p className="font-display text-2xl text-cream">No dish called “{q}”</p>
          <p className="mt-2 text-sm text-blush">Try karahi, kebab or biryani, or ask Bell for help.</p>
        </div>
      )}
      <CartBar />
    </div>
  );
}
