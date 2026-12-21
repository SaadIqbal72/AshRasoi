'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Handbag, Plus, Tag, Trash, X } from '@phosphor-icons/react';
import { useCart } from './CartProvider';
import { Stepper } from './Stepper';
import { rupees } from '@/lib/format';
import { discountRate } from '@/lib/pricing';
import { findItem } from '@/lib/data/catalog';

const MODE_TEXT = { delivery: 'Delivery, about 40 minutes', pickup: 'Pickup, ready in about 25 minutes', dine_in: 'Dine in, ready when you sit' };

/** The order sidebar: a cream receipt that slides in from the right. */
export function CartDrawer({ branchName }: { branchName: string }) {
  const c = useCart();
  const panel = useRef<HTMLDivElement>(null);
  const [code, setCode] = useState(c.code);
  const [codeMsg, setCodeMsg] = useState<string | null>(null);

  useEffect(() => { setCode(c.code); }, [c.code]);
  useEffect(() => {
    if (!c.open) return;
    panel.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && c.setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [c.open, c]);

  if (!c.open) return null;
  const naan = findItem('roghni-naan');
  const hasNaan = c.lines.some((l) => l.slug === 'roghni-naan');
  const apply = () => {
    if (!code.trim()) { c.setCode(''); setCodeMsg(null); return; }
    if (discountRate(code)) { c.setCode(code.trim().toUpperCase()); setCodeMsg(null); }
    else setCodeMsg('This code does not work. Check the spelling and try again.');
  };

  return (
    <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="Close your order" onClick={() => c.setOpen(false)} className="absolute inset-0 bg-night/70 backdrop-blur-[2px]" />
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="cart-title"
        className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-cream text-ink outline-none shadow-2xl">
        <div className="flex items-start justify-between px-6 pb-4 pt-6">
          <div>
            <p className="text-xs text-sub">{branchName}</p>
            <h2 id="cart-title" className="font-display text-[1.75rem] leading-tight">Your order</h2>
            <p className="text-xs text-sub">{MODE_TEXT[c.mode]}</p>
          </div>
          <button type="button" onClick={() => c.setOpen(false)} aria-label="Close" className="grid size-10 place-items-center rounded-full border border-edge hover:bg-paper"><X className="size-4" /></button>
        </div>
        <div className="receipt-rule mx-6" />

        {c.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="grid size-14 place-items-center rounded-full bg-paper"><Handbag className="size-6" /></span>
            <p className="font-display text-2xl">Nothing here yet</p>
            <p className="text-sm text-sub">Add a dish from the menu and it shows up here.</p>
            <Link href="/menu" onClick={() => c.setOpen(false)} className="btn btn-ink">See the menu</Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {c.lines.map((l) => (
                <li key={l.key} className="flex gap-3">
                  {l.image ? <Image src={l.image} alt="" width={64} height={64} className="size-16 shrink-0 rounded-[2px] object-cover" /> : null}
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3"><p className="text-sm font-semibold">{l.name}</p><p className="text-sm font-semibold">{rupees(l.unitPrice * l.quantity)}</p></div>
                    {l.options ? <p className="text-xs text-sub">{l.options}</p> : null}
                    <div className="mt-2 flex items-center justify-between">
                      <Stepper value={l.quantity} min={1} onChange={(q) => c.setQuantity(l.key, q)} label={l.name} />
                      <button type="button" onClick={() => c.setQuantity(l.key, 0)} className="inline-flex items-center gap-1 text-xs text-sub hover:text-ink"><Trash className="size-3.5" />Remove</button>
                    </div>
                  </div>
                </li>
              ))}
              {naan && !hasNaan ? (
                <li className="flex items-center gap-3 rounded-[2px] bg-paper p-3">
                  <Image src={naan.image!} alt="" width={44} height={44} className="size-11 rounded-[2px] object-cover" />
                  <div className="flex-1"><p className="text-sm font-semibold">Add roghni naan?</p><p className="text-xs text-sub">{rupees(naan.price)}, straight from the tandoor</p></div>
                  <button type="button" aria-label="Add roghni naan" onClick={() => c.add({ slug: naan.slug, name: naan.name, image: naan.image, options: '', unitPrice: naan.price })}
                    className="grid size-9 place-items-center rounded-[2px] bg-ink text-cream"><Plus className="size-4" /></button>
                </li>
              ) : null}
            </ul>
            <div className="space-y-4 border-t border-edge px-6 pb-6 pt-4">
              <div>
                <div className="flex gap-2">
                  <label className="flex flex-1 items-center gap-3 rounded-[2px] border border-edge bg-white px-3 py-1.5 focus-within:border-gold">
                    <Tag className="size-5 text-sub" />
                    <span className="flex-1"><span className="block text-[0.6875rem] text-sub">Discount code</span>
                      <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && apply()} className="w-full bg-transparent text-sm font-medium uppercase outline-none" placeholder="ASH10" /></span>
                  </label>
                  <button type="button" onClick={apply} className="btn btn-ink btn-sm h-auto">Apply</button>
                </div>
                {codeMsg ? <p className="mt-1.5 text-xs text-live">{codeMsg}</p> : null}
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between"><span>Dishes</span><span>{rupees(c.totals.dishes)}</span></div>
                {c.totals.discount ? <div className="flex justify-between text-green-dark"><span>Code {c.code}</span><span>- {rupees(c.totals.discount)}</span></div> : null}
                <p className="text-xs text-sub">Delivery and tax come next</p>
              </div>
              <Link href="/checkout" onClick={() => c.setOpen(false)} className="btn btn-ink w-full">Go to checkout</Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
