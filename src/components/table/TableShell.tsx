'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BellSimple, CallBell, CheckCircle, ForkKnife, Receipt, Sparkle } from '@phosphor-icons/react';
import { FlameMark } from '@/components/ui/Logo';
import { rupees } from '@/lib/format';
import { useTable } from './TableProvider';

/** Header with the table number and the waiter button. */
export function TableHeader({ title }: { title?: string }) {
  const { visit } = useTable();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-deep/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-xl items-center gap-3 px-4">
        <FlameMark className="size-7 shrink-0 text-gold" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-[1.0625rem] leading-tight text-cream">{title ?? 'Ash Rasoi'}</p>
          <p className="truncate text-xs text-blush">Table {visit.table}, {visit.area.toLowerCase()}</p>
        </div>
        {visit.status !== 'closed' ? <WaiterButton /> : null}
      </div>
    </header>
  );
}

export function WaiterButton({ large }: { large?: boolean }) {
  const { visit, callWaiter } = useTable();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const called = visit.waiterCalled;
  const go = async () => { setBusy(true); setErr(''); const e = await callWaiter(); if (e) setErr(e); setBusy(false); };
  return (
    <div className={large ? 'w-full' : ''}>
      <button type="button" onClick={go} disabled={busy || called} aria-live="polite"
        className={`${large ? 'btn w-full' : 'inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-xs font-semibold'} ${called ? 'border border-green bg-green/15 text-cream' : 'border border-gold text-gold-light hover:bg-gold hover:text-ink'} disabled:cursor-default`}>
        {called ? <CheckCircle weight="fill" className="size-4 text-green" /> : <CallBell weight="fill" className="size-4" />}
        {called ? 'Waiter coming' : busy ? 'Calling…' : 'Call waiter'}
      </button>
      {err ? <p role="alert" className="mt-1 text-xs text-rose">{err}</p> : null}
    </div>
  );
}

/** Bottom bar: Menu, Bell, My order, Bill. The cart bar sits on top of it when the cart has food. */
export function TableNav({ hideCart }: { hideCart?: boolean }) {
  const { base, visit, cartCount, cartTotal } = useTable();
  const path = usePathname();
  const live = visit.orders.some((o) => !['served', 'cancelled'].includes(o.status));
  const items = [
    { href: `${base}/menu`, label: 'Menu', icon: ForkKnife },
    { href: `${base}/bell`, label: 'Ask Bell', icon: Sparkle, bell: true },
    { href: `${base}/order`, label: 'My order', icon: BellSimple, dot: live },
    { href: `${base}/bill`, label: 'Bill', icon: Receipt },
  ];
  return (
    <div className="fixed inset-x-0 bottom-0 z-30">
      {!hideCart && cartCount > 0 && visit.status !== 'closed' ? (
        <div className="mx-auto max-w-xl px-4 pb-3">
          <Link href={`${base}/cart`} className="flex h-14 items-center gap-3 rounded-[4px] bg-gold px-4 text-ink shadow-[0_18px_40px_-18px_rgb(0_0_0/.8)] hover:bg-gold-light">
            <span className="grid size-8 place-items-center rounded-full bg-ink text-sm font-semibold text-gold-light">{cartCount}</span>
            <span className="flex-1 text-sm font-semibold uppercase tracking-[0.08em]">Review order</span>
            <span className="font-semibold">{rupees(cartTotal)}</span>
          </Link>
        </div>
      ) : null}
      <nav aria-label="Table" className="border-t border-line bg-deep/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <ul className="mx-auto grid max-w-xl grid-cols-4">
          {items.map(({ href, label, icon: Icon, bell, dot }) => {
            const on = path === href || path.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link href={href} aria-current={on ? 'page' : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold ${on ? 'text-gold' : 'text-blush hover:text-cream'}`}>
                  {bell ? (
                    <span className={`bell-cta grid size-8 place-items-center rounded-full ${on ? 'bg-gold text-ink' : 'bg-gold/90 text-ink'}`}><Icon weight="fill" className="size-4.5" /></span>
                  ) : <Icon weight={on ? 'fill' : 'regular'} className="size-6" />}
                  <span className={bell ? '-mt-0.5' : ''}>{bell ? 'Bell' : label}</span>
                  {dot ? <span className="absolute right-[calc(50%-18px)] top-3 size-2 rounded-full bg-live ring-2 ring-deep" aria-label="Order on its way" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** Page body for table screens. Leaves room for the bars at the bottom. */
export function TablePage({ children, title, hideCart, roomy }: { children: React.ReactNode; title?: string; hideCart?: boolean; roomy?: boolean }) {
  return (
    <div className="min-h-dvh bg-base">
      <TableHeader title={title} />
      <main id="main" className={`mx-auto max-w-xl px-4 ${roomy ? 'pb-48' : 'pb-28'}`}>{children}</main>
      <TableNav hideCart={hideCart} />
    </div>
  );
}
