'use client';
import { useState } from 'react';
import { Select } from '@/dashboard/components/Select';
import { MagnifyingGlass, X } from '@/global/components/icons';
import { Dish, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { setAvailableAction } from '@/dashboard/kitchen/lib/actions';

/** Turn dishes off when the kitchen runs out, and back on later. Sold out dishes cannot be ordered at the till, by QR or online. */
export function SoldOut({ menu }) {
  const { act, busy, toast } = useAct();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [onlyOut, setOnlyOut] = useState(false);
  const catName = Object.fromEntries(menu.categories.map((c) => [c.id, c.name]));
  const cats = menu.categories.filter((c) => menu.items.some((m) => m.categoryId === c.id));
  const out = menu.items.filter((m) => !m.available);
  const s = q.trim().toLowerCase();
  const list = menu.items.filter((m) => (cat === 'all' || m.categoryId === cat) && (!onlyOut || !m.available) && (!s || m.name.toLowerCase().includes(s)));
  const flip = (m) => act(m.id, () => setAvailableAction(m.id, !m.available), m.available ? `${m.name} is sold out` : `${m.name} is back on`);

  return (
    <section aria-labelledby="sold" className="min-w-0 self-start rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9] 2xl:sticky 2xl:top-[102px]">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="sold" className="font-display text-xl text-[var(--color-base)]">Sold out</h2>
        <span className="text-sm text-[#5f5f66]">{out.length} of {menu.items.length} dishes</span>
      </div>
      <p className="mt-1 text-sm text-[#5f5f66]">Guests and staff cannot order a sold out dish: not at the till, by QR or on the website. Turn it back on when you have it again.</p>
      {out.length ? (
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Sold out now">
          {out.map((m) => <li key={m.id}><button type="button" disabled={busy === m.id} onClick={() => flip(m)} title="Put back on the menu" className="inline-flex items-center gap-1 rounded-full bg-[#fdecea] px-2.5 py-1 text-xs font-semibold text-[#b82118] hover:bg-[#f9cfcb] disabled:opacity-50">{m.name}<X weight="bold" className="size-3" aria-label="put back on" /></button></li>)}
        </ul>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[8px] border border-[#e6e6e9] bg-[#f5f5f6] px-3 focus-within:border-[var(--color-base)]">
          <MagnifyingGlass className="size-4 text-[#8e8e95]" aria-hidden />
          <span className="sr-only">Find a dish</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a dish" className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-[#8e8e95]" />
        </label>
        <label className="sr-only" htmlFor="so-cat">Category</label>
        <Select id="so-cat" value={cat} onChange={(e) => setCat(e.target.value)} className="h-10 rounded-[8px] border border-[#e6e6e9] bg-white px-2 text-sm">
          <option value="all">All categories</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </div>
      <label className="mt-2 inline-flex items-center gap-2 text-sm text-[#5f5f66]"><input type="checkbox" checked={onlyOut} onChange={(e) => setOnlyOut(e.target.checked)} className="size-4 accent-[var(--color-base)]" />Only sold out</label>

      <ul className="mt-2 max-h-[60dvh] divide-y divide-[#f0f0f2] overflow-y-auto pr-1 [scrollbar-width:thin]">
        {list.map((m) => (
          <li key={m.id} className="flex items-center gap-3 py-2.5">
            <Dish src={m.image} size={36} />
            <span className="min-w-0 flex-1">
              <span className={`block truncate text-sm font-semibold ${m.available ? '' : 'text-[#8e8e95] line-through'}`}>{m.name}</span>
              <span className="text-xs text-[#8e8e95]">{catName[m.categoryId] ?? ''}</span>
            </span>
            <span className={`w-16 text-right text-xs font-semibold ${m.available ? 'text-[#1c7549]' : 'text-[#b82118]'}`}>{m.available ? 'On' : 'Sold out'}</span>
            <button type="button" role="switch" aria-checked={m.available} aria-label={`${m.name} can be ordered`} disabled={busy === m.id} onClick={() => flip(m)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${m.available ? 'bg-[#1c7549]' : 'bg-[#d5d5da]'}`}>
              <span aria-hidden className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${m.available ? 'left-[22px]' : 'left-0.5'}`} />
            </button>
          </li>
        ))}
        {!list.length ? <li className="py-6 text-center text-sm text-[#8e8e95]">No dishes match.</li> : null}
      </ul>
      {toast}
    </section>
  );
}
