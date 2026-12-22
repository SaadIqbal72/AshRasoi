'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CallBell, Check, CheckCircle, Fire, ForkKnife, HourglassMedium, Plus, X } from '@phosphor-icons/react';
import { TablePage } from '@/components/table/TableShell';
import { useTable } from '@/components/table/TableProvider';
import { useNow } from '@/components/table/LiveOrderCard';
import { rupees } from '@/lib/format';
import type { TOrder, TStatus } from '@/lib/table/types';
import { clock, currentOrder, FLOW, headline, STEP_NAMES } from '@/lib/table/status';

const STEPS: { at: TStatus; icon: typeof Check; hint: string }[] = [
  { at: 'new', icon: HourglassMedium, hint: 'Our staff are checking it' },
  { at: 'accepted', icon: Check, hint: 'The kitchen starts soon' },
  { at: 'cooking', icon: Fire, hint: 'On the charcoal now' },
  { at: 'ready', icon: CallBell, hint: 'Your waiter is bringing it' },
  { at: 'served', icon: ForkKnife, hint: 'Enjoy your meal' },
];

export default function TableOrder() {
  const { visit, base } = useTable();
  const now = useNow();
  const [fresh, setFresh] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).get('new')) { setFresh(true); window.history.replaceState(null, '', `${base}/order`); } }, [base]);
  const cur = currentOrder(visit);
  if (!cur) {
    return (
      <TablePage title="My order">
        <div className="py-20 text-center"><h1 className="font-display text-[1.75rem]">No order yet</h1><p className="mt-2 text-sm text-blush">When you send food to the kitchen, you can follow it here.</p><Link href={`${base}/menu`} className="btn btn-gold mt-8">See the menu</Link></div>
      </TablePage>
    );
  }
  const h = headline(cur, now);
  const here = FLOW.indexOf(cur.status);
  const others = visit.orders.filter((o) => o.id !== cur.id);
  return (
    <TablePage title="My order">
      {fresh ? <p role="status" className="mt-5 flex items-center gap-2 rounded-[4px] border border-green/60 bg-green/10 px-4 py-3 text-sm"><CheckCircle weight="fill" className="size-5 text-green" />Sent to the kitchen. Order {cur.no}.</p> : null}
      <section className="mt-5 rounded-[4px] border border-line bg-rail p-5" aria-labelledby="time">
        <div className="flex items-center justify-between text-xs"><span className="font-semibold text-gold-light">Order {cur.no}, table {visit.table}</span><span className="text-blush">Sent {clock(cur.placedAt)}</span></div>
        <div className="mt-4 flex items-center justify-between gap-4">
          <div aria-live="polite" id="time">
            <p className="flex items-baseline gap-2"><span className={`font-display leading-none ${h.unit ? 'text-[4.5rem]' : 'text-[2.75rem]'}`}>{h.big}</span>{h.unit ? <span className="text-lg text-blush">{h.unit}</span> : null}</p>
            <p className="mt-2 text-sm text-blush">{h.line}</p>
          </div>
          {cur.status === 'cancelled' ? <X className="size-12 text-rose" /> : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cur.items[0]?.image ?? '/images/menu/karahi.jpg'} alt="" className={`size-24 shrink-0 rounded-full border-2 border-gold object-cover ${cur.status === 'cooking' ? 'motion-safe:animate-[spin_24s_linear_infinite]' : ''}`} />
          )}
        </div>
        {cur.status !== 'cancelled' ? (
          <ol className="mt-6 space-y-0">
            {STEPS.map((s, i) => {
              const p = FLOW.indexOf(s.at), done = p < here || cur.status === 'served', on = p === here && !done;
              const Icon = done ? Check : s.icon;
              const at = cur.events[s.at];
              return (
                <li key={s.at} aria-current={on ? 'step' : undefined} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < STEPS.length - 1 ? <span aria-hidden className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-px ${done ? 'bg-gold' : 'bg-line'}`} /> : null}
                  <span className={`grid size-10 shrink-0 place-items-center rounded-full ${done ? 'bg-gold text-ink' : on ? 'bg-cream text-ink ring-4 ring-gold/30' : 'border border-line text-mute'}`}><Icon weight="bold" className="size-4.5" /></span>
                  <span className="pt-1"><span className={`block text-sm ${on ? 'font-semibold text-cream' : done ? 'text-cream' : 'text-mute'}`}>{STEP_NAMES[s.at]}</span><span className="block text-xs text-blush">{done && at ? clock(at) : on ? s.hint : ''}</span></span>
                </li>
              );
            })}
          </ol>
        ) : null}
      </section>
      <OrderLines order={cur} />
      {others.length ? <h2 className="mt-8 font-display text-lg">Earlier at this table</h2> : null}
      {others.map((o) => <OrderLines key={o.id} order={o} showStatus />)}
      {visit.status !== 'closed' ? (
        <div className="mt-8 grid grid-cols-2 gap-3">
          <Link href={`${base}/menu`} className="btn btn-gold"><Plus weight="bold" className="size-4" />Order more</Link>
          <Link href={`${base}/bill`} className="btn btn-outline">The bill</Link>
        </div>
      ) : null}
    </TablePage>
  );
}

function OrderLines({ order: o, showStatus }: { order: TOrder; showStatus?: boolean }) {
  return (
    <section className="mt-4 rounded-[4px] border border-line p-4">
      <div className="flex justify-between text-sm font-semibold"><span>{showStatus ? `Order ${o.no}, ${STEP_NAMES[o.status].toLowerCase()}` : `${o.items.reduce((s, i) => s + i.quantity, 0)} items`}</span><span className="text-gold-light">{rupees(o.total)}</span></div>
      <ul className="mt-3 space-y-2.5">
        {o.items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.image ?? '/images/menu/karahi.jpg'} alt="" className="size-10 rounded-[4px] object-cover" />
            <span className="min-w-0 flex-1 truncate">{i.name}{i.options ? <span className="block truncate text-xs text-blush">{i.options}</span> : null}</span>
            <span className="font-semibold">{i.quantity} ×</span>
          </li>
        ))}
      </ul>
      {o.note ? <p className="mt-3 rounded-[2px] bg-raise px-3 py-2 text-xs text-gold-light">Note: {o.note}</p> : null}
    </section>
  );
}
