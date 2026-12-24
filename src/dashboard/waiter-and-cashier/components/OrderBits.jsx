'use client';
import { useState } from 'react';
import { Clock } from '@/global/components/icons';
import { setStatusAction } from '@/dashboard/waiter-and-cashier/lib/actions';
import { Dish, Pill, SERVICE, at, rs, statusOf, timing, toneBadge, toneBar, useNow } from './ui';

const btn = 'inline-flex h-9 items-center justify-center gap-1.5 rounded-[8px] px-3.5 text-sm font-semibold transition-colors disabled:opacity-50';
export const BTN = {
  dark: `${btn} bg-[var(--color-base)] text-cream hover:bg-[var(--color-raise)]`,
  gold: `${btn} bg-gold text-ink hover:bg-gold-light`,
  green: `${btn} bg-[#1c7549] text-white hover:bg-[#165f3b]`,
  line: `${btn} border border-[#d5d5da] bg-white text-[#1f1f1f] hover:bg-[#f5f5f6]`,
  red: `${btn} text-[#b82118] hover:bg-[#fdecea]`,
};

/** The next step for an order, as buttons. Update time asks for minutes. */
export function OrderActions({ o, act, busy, onBill, compact }) {
  const [asking, setAsking] = useState(false);
  const [mins, setMins] = useState(10);
  const go = (status, label, m) => act(`${o.id}:${status ?? 'time'}`, () => setStatusAction(o.id, status, m), label);
  const b = (k) => busy === `${o.id}:${k}`;
  if (asking) return (
    <form onSubmit={(e) => { e.preventDefault(); setAsking(false); go(null, 'Time updated', mins); }} className="flex items-center gap-2">
      <label className="text-xs text-[#5f5f66]" htmlFor={`m-${o.id}`}>More minutes</label>
      <input id={`m-${o.id}`} type="number" min={1} max={120} value={mins} onChange={(e) => setMins(e.target.value)} className="h-9 w-16 rounded-[8px] border border-[#d5d5da] px-2 text-sm" />
      <button className={BTN.dark}>Save</button><button type="button" onClick={() => setAsking(false)} className={BTN.red}>Back</button>
    </form>
  );
  if (o.status === 'new') return <div className="flex gap-2"><button disabled={b('cancelled')} onClick={() => go('cancelled', 'Order rejected')} className={BTN.red}>Reject</button><button disabled={b('accepted')} onClick={() => go('accepted', `Order ${o.no} accepted`)} className={BTN.green}>Accept</button></div>;
  if (o.status === 'accepted' || o.status === 'cooking') return <div className="flex gap-2">{!compact ? <button onClick={() => setAsking(true)} className={BTN.line}><Clock className="size-4" />Update time</button> : null}<button disabled={b('ready')} onClick={() => go('ready', 'Marked ready')} className={BTN.dark}>Mark ready</button></div>;
  if (o.status === 'ready') return o.service === 'delivery'
    ? <button disabled={b('on_the_way')} onClick={() => go('on_the_way', 'Sent with the rider')} className={BTN.dark}>Rider took it</button>
    : <button disabled={b('served')} onClick={() => go('served', o.service === 'dine_in' ? 'Marked served' : 'Picked up')} className={BTN.green}>{o.service === 'dine_in' ? 'Mark served' : 'Picked up'}</button>;
  if ((o.status === 'served' || o.status === 'delivered') && !o.paid && onBill) return <button onClick={onBill} className={BTN.gold}>Take bill</button>;
  return null;
}

/** One order as a card: table badge, dishes, progress bar, total and the next step. */
export function OrderCard({ o, act, busy, onBill, onOpen, maxItems = 4, selected }) {
  const now = useNow();
  const s = statusOf(o, now);
  const t = timing(o, now);
  const [label] = SERVICE[o.service] ?? SERVICE.dine_in;
  const items = o.items.slice(0, maxItems);
  const more = o.items.length - items.length;
  return (
    <article className={`flex flex-col rounded-[12px] bg-white p-4 ring-1 ${t.late ? 'ring-2 ring-[#d92b20]' : selected ? 'ring-2 ring-[var(--color-base)]' : 'ring-[#e6e6e9]'}`}>
      <header className="flex items-start gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-[10px] text-[1.05rem] font-bold ${toneBadge(s.tone)}`}>{o.table ?? (label[0])}</span>
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 text-left">
          <span className="block truncate font-semibold">{o.table ? `Table ${o.table}` : o.customer ?? label}</span>
          <span className="block text-xs text-[#8e8e95]">Order {o.no}, {at(o.placedAt)}{o.channel === 'qr_table' ? ', by QR' : o.channel === 'website' ? ', website' : ''}</span>
        </button>
        <Pill s={s} />
      </header>
      {['accepted', 'cooking', 'ready'].includes(o.status) ? <div aria-hidden className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#f0f0f2]"><span className={`block h-full rounded-full ${toneBar(s.tone)}`} style={{ width: `${o.status === 'ready' ? 100 : t.progress * 100}%` }} /></div> : null}
      <ul className="mt-3 flex-1 space-y-2">
        {items.map((i) => <li key={i.id} className="flex items-center gap-2.5 text-sm"><Dish src={i.image} size={32} /><span className="min-w-0 flex-1 truncate">{i.name}{i.options ? <span className="block truncate text-[11px] text-[#8e8e95]">{i.options}</span> : null}</span><span className="text-[#5f5f66]">{i.quantity} × {Math.round(i.unitPrice)}</span></li>)}
        {more > 0 ? <li className="pl-[42px] text-xs text-[#8e8e95]">+ {more} more</li> : null}
      </ul>
      {o.note ? <p className="mt-2 rounded-[6px] bg-[#fbf3e1] px-2.5 py-1.5 text-xs text-[#6b520e]">{o.note}</p> : null}
      <footer className="mt-3 flex flex-wrap items-end justify-between gap-2 border-t border-dashed border-[#e6e6e9] pt-3">
        <span><span className="block text-xs text-[#8e8e95]">{o.items.reduce((x, i) => x + i.quantity, 0)} items</span><span className="font-display text-xl">{rs(o.total)}</span></span>
        <OrderActions o={o} act={act} busy={busy} onBill={onBill} />
      </footer>
    </article>
  );
}
