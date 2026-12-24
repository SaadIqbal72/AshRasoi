'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight } from '@/global/components/icons';
import { FLOW, headline, STEP_NAMES } from '@/qr-ordering/lib/status';
import { useTable } from './TableProvider';

export function useNow(every = 10_000) {
  // whole minute first, so server and phone draw the same text while loading; the exact time right after
  const [now, setNow] = useState(() => Math.floor(Date.now() / 60_000) * 60_000);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), every); return () => clearInterval(t); }, [every]);
  return now;
}

/** Small live card: how long until the food comes, with a link to the full status. */
export function LiveOrderCard({ order }) {
  const { base } = useTable();
  const now = useNow();
  const h = headline(order, now);
  const step = FLOW.indexOf(order.status);
  return (
    <Link href={`${base}/order`} className="block rounded-[4px] border border-gold/60 bg-rail p-4 hover:border-gold">
      <div className="flex items-center justify-between text-xs"><span className="font-semibold text-gold-light">Order {order.no}</span><span className="text-blush">{STEP_NAMES[order.status]}</span></div>
      <p className="mt-2 flex items-baseline gap-2" aria-live="polite"><span className="font-display text-[2.25rem] leading-none">{h.big}</span>{h.unit ? <span className="text-sm text-blush">{h.unit}</span> : null}</p>
      <p className="mt-1 text-xs text-blush">{h.line}</p>
      {order.status !== 'cancelled' ? <div className="mt-3 grid grid-cols-5 gap-1" aria-hidden>{FLOW.map((s, i) => <span key={s} className={`h-1 rounded-full ${i <= step ? 'bg-gold' : 'bg-line'}`} />)}</div> : null}
      <span className="link-caps mt-3">See your order <ArrowRight className="size-4" /></span>
    </Link>
  );
}
