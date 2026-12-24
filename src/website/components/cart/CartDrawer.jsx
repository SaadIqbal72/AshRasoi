'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Handbag, Plus, Tag, Trash, X, LockSimple, CreditCard, ForkKnife } from '@/global/components/icons';
import { useCart } from './CartProvider';
import { Stepper } from '@/global/components/Stepper';
import { rupees } from '@/global/lib/format';
import { discountRate } from '@/website/lib/pricing';
import { findItem } from '@/global/lib/data/catalog';

const MODE_TEXT = { delivery: 'Delivery, about 40 minutes', pickup: 'Pickup, ready in about 25 minutes', dine_in: 'Dine in, ready when you sit' };

/** The order sidebar from the Figma design: cream paper with a torn left edge. */
export function CartDrawer({ branchName, signedIn }) {
  const c = useCart();
  const panel = useRef(null);
  const [code, setCode] = useState(c.code);
  const [codeMsg, setCodeMsg] = useState(null);

  useEffect(() => { setCode(c.code); }, [c.code]);
  useEffect(() => {
    if (!c.open) return;
    panel.current?.focus();
    const esc = (e) => e.key === 'Escape' && c.setOpen(false);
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
  const close = () => c.setOpen(false);

  return (
    <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="Close your order" onClick={close} className="absolute inset-0 bg-night/75" />
      <div className="absolute inset-y-0 right-0 flex w-full sm:w-[520px]">
        <span aria-hidden className="teeth-left hidden w-2.5 shrink-0 sm:block" />
        <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="cart-title"
          className="flex min-w-0 flex-1 flex-col gap-4 overflow-y-auto bg-cream px-5 pb-7 pt-6 text-ink outline-none sm:gap-[18px] sm:px-8 sm:pb-8 sm:pt-7">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-sub">{branchName}</p>
              <h2 id="cart-title" className="font-display text-[2rem] leading-tight">Your order</h2>
              <p className="text-sm text-sub">{MODE_TEXT[c.mode]}</p>
            </div>
            <button type="button" onClick={close} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full bg-paper hover:bg-edge"><X className="size-6" /></button>
          </div>
          <div className="rule-dash" />

          {c.lines.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-paper"><Handbag className="size-6" /></span>
              <p className="font-display text-2xl">Nothing here yet</p>
              <p className="text-sm text-sub">Add a dish from the menu and it shows up here.</p>
              <Link href="/menu" onClick={close} className="btn btn-maroon"><ForkKnife className="size-4" />See the menu</Link>
            </div>
          ) : (
            <>
              <ul className="space-y-[18px]">
                {c.lines.map((l) => (
                  <li key={l.key} className="flex gap-4">
                    {l.image ? <Image src={l.image} alt="" width={80} height={80} className="size-20 shrink-0 rounded-[2px] object-cover" /> : null}
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between gap-3"><p className="font-semibold">{l.name}</p><p className="whitespace-nowrap text-sm font-semibold">{rupees(l.unitPrice * l.quantity)}</p></div>
                      {l.options ? <p className="mt-0.5 text-sm text-sub">{l.options}</p> : null}
                      <div className="mt-2.5 flex items-center justify-between">
                        <Stepper size="lg" value={l.quantity} min={1} onChange={(q) => c.setQuantity(l.key, q)} label={l.name} />
                        <button type="button" onClick={() => c.setQuantity(l.key, 0)} className="inline-flex items-center gap-1.5 text-sm text-sub hover:text-ink"><Trash className="size-[18px]" />Remove</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="rule-dash" />
              {naan && !hasNaan ? (
                <div className="flex items-center gap-3.5 rounded-[2px] bg-paper p-3">
                  <Image src={naan.image} alt="" width={56} height={56} className="size-14 rounded-[2px] object-cover" />
                  <div className="flex-1"><p className="font-semibold">Add roghni naan?</p><p className="text-sm text-sub">{rupees(naan.price)}, straight from the tandoor</p></div>
                  <button type="button" aria-label="Add roghni naan" onClick={() => c.add({ slug: naan.slug, name: naan.name, image: naan.image, options: '', unitPrice: naan.price })}
                    className="grid size-11 shrink-0 place-items-center rounded-[2px] bg-base text-cream hover:bg-raise"><Plus className="size-5" /></button>
                </div>
              ) : null}
              <div className="flex-1" />
              <div>
                <div className="flex items-center gap-2">
                  <label className="flex flex-1 items-center gap-3 rounded-[4px] border border-edge bg-white p-2.5 focus-within:border-gold">
                    <span className="grid size-10 shrink-0 place-items-center rounded-[2px] bg-paper"><Tag className="size-5" /></span>
                    <span className="min-w-0 flex-1"><span className="block text-xs text-sub">Discount code</span>
                      <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && apply()} className="w-full bg-transparent text-[1rem] font-medium uppercase outline-none" placeholder="ASH10" /></span>
                  </label>
                  <button type="button" onClick={apply} className="btn btn-maroon h-[54px] px-7"><Tag className="size-4" />Apply</button>
                </div>
                {codeMsg ? <p className="mt-1.5 text-xs text-live">{codeMsg}</p> : null}
              </div>
              <div className="rule-dash" />
              <div className="space-y-1.5">
                <div className="flex justify-between text-[1rem]"><span className="text-sub">Dishes</span><span>{rupees(c.totals.dishes)}</span></div>
                {c.totals.discount ? <div className="flex justify-between text-[1rem]"><span className="text-sub">Code {c.code}</span><span className="text-green-dark">- {rupees(c.totals.discount)}</span></div> : null}
                <p className="text-sm text-sub">Delivery and tax come next</p>
              </div>
              {signedIn ? (
                <Link href="/checkout" onClick={close} className="btn btn-maroon h-[54px] w-full"><CreditCard className="size-4" />Go to checkout</Link>
              ) : (
                <div className="space-y-2">
                  <Link href="/sign-in?next=/checkout" onClick={close} className="btn btn-maroon h-[54px] w-full"><LockSimple className="size-4" />Sign in to order</Link>
                  <p className="text-center text-xs text-sub">We keep your dishes here. New here? <Link href="/sign-up?next=/checkout" onClick={close} className="font-semibold text-ink underline">Create an account</Link></p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
