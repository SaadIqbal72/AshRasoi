'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowsDownUp, CheckCircle, SquaresFour } from '@/global/components/icons';
import { OrderCard } from './OrderBits';
import { PaymentDone, PaymentModal } from './Payment';
import { Dish, Modal, statusOf, useAct, useLiveRefresh, useNow } from './ui';

const TABS = [['all', 'All'], ['new', 'New'], ['preparing', 'Preparing'], ['ready', 'Ready'], ['served', 'Served']];
const inTab = (o, k) => k === 'all' || (k === 'new' && o.status === 'new') || (k === 'preparing' && ['accepted', 'cooking'].includes(o.status)) || (k === 'ready' && o.status === 'ready') || (k === 'served' && ['served', 'on_the_way', 'delivered'].includes(o.status));
const CELL = { new: 'bg-[#fdecea] text-[#b82118] ring-1 ring-[#f9cfcb]', late: 'bg-[#d92b20] text-white', cooking: 'bg-[#fff1d1] text-[#855300]', green: 'bg-[#e3f4eb] text-[#1c7549]', dining: 'bg-[var(--color-base)] text-cream', free: 'bg-[#f0f0f2] text-[#5f5f66]' };

export function OrderBoard({ live, restaurant }) {
  useLiveRefresh();
  const now = useNow();
  const { act, busy, toast } = useAct();
  const [tab, setTab] = useState('all');
  const [oldFirst, setOldFirst] = useState(false);
  const [bill, setBill] = useState(null);
  const [paid, setPaid] = useState(null);
  const list = useMemo(() => live.orders.filter((o) => inTab(o, tab) && o.status !== 'cancelled').sort((a, b) => (oldFirst ? 1 : -1) * a.placedAt.localeCompare(b.placedAt)), [live.orders, tab, oldFirst]);
  const counts = Object.fromEntries(TABS.map(([k]) => [k, live.orders.filter((o) => inTab(o, k) && o.status !== 'cancelled').length]));
  const cell = (t) => {
    const mine = live.orders.filter((o) => o.sessionId && o.sessionId === t.sessionId && ['new', 'accepted', 'cooking', 'ready'].includes(o.status));
    if (!t.sessionId) return 'free';
    if (!mine.length) return 'dining';
    const tones = mine.map((o) => statusOf(o, now).tone);
    return ['late', 'new', 'green', 'cooking'].find((x) => tones.includes(x)) ?? 'dining';
  };
  const shown = live.tables.slice(0, 30);
  const tally = shown.reduce((m, t) => { const c = cell(t); m[c] = (m[c] ?? 0) + 1; return m; }, {});
  const billFor = (o) => {
    const orders = o.sessionId ? live.orders.filter((x) => x.sessionId === o.sessionId && x.status !== 'cancelled') : [o];
    setBill({ sessionId: o.sessionId, orderId: o.sessionId ? null : o.id, kicker: o.table ? `Table ${o.table}` : `Order ${o.no}`, title: o.customer ?? `${orders.length} ${orders.length === 1 ? 'order' : 'orders'}`, lines: orders.flatMap((x) => x.items), total: orders.reduce((x, y) => x + y.total, 0), table: o.table, orders, service: o.service });
  };
  return (
    <div className="grid gap-5 p-5 lg:p-6 2xl:grid-cols-[1fr_320px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Order status" className="flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-[#e6e6e9]">
            {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${tab === k ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66] hover:text-[#1f1f1f]'}`}>{k === 'all' ? <SquaresFour className="size-4" /> : null}{l}{k === 'all' || counts[k] ? <span className={`rounded-full px-1.5 text-[11px] ${tab === k ? 'bg-gold text-ink' : 'bg-[#f0f0f2]'}`}>{counts[k]}</span> : null}</button>)}
          </div>
          <button type="button" onClick={() => setOldFirst((x) => !x)} className="ml-auto inline-flex h-9 items-center gap-2 rounded-[8px] bg-white px-3 text-sm font-semibold ring-1 ring-[#e6e6e9] hover:ring-[#8e8e95]"><ArrowsDownUp className="size-4" />{oldFirst ? 'Oldest first' : 'Newest first'}</button>
        </div>
        {list.length ? <div className="mt-4 grid gap-4 md:grid-cols-2">{list.map((o) => <OrderCard key={o.id} o={o} act={act} busy={busy} onBill={() => billFor(o)} />)}</div>
          : <p className="mt-4 flex items-center gap-2 rounded-[12px] bg-white p-6 text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]"><CheckCircle weight="fill" className="size-5 text-[#1c7549]" />Nothing here right now.</p>}
      </div>
      <aside className="space-y-5">
        <section className="rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9]" aria-labelledby="tbl">
          <div className="flex items-baseline justify-between"><h2 id="tbl" className="font-display text-xl text-[var(--color-base)]">Tables</h2><span className="text-sm text-[#5f5f66]">{live.tables.filter((t) => !t.sessionId).length} of {live.tables.length} free</span></div>
          <ul className="mt-3 grid grid-cols-5 gap-2">{shown.map((t) => <li key={t.number}><Link href={`/dashboard/live-tables?table=${t.number}`} title={`Table ${t.number}`} className={`grid aspect-square place-items-center rounded-[8px] text-sm font-semibold ${CELL[cell(t)]}`}>{t.number}</Link></li>)}</ul>
          <ul className="mt-3 grid grid-cols-2 gap-1.5 text-xs text-[#5f5f66]">{[['new', 'New'], ['cooking', 'Preparing'], ['late', 'Late'], ['green', 'Ready'], ['dining', 'Dining'], ['free', 'Free']].map(([k, l]) => <li key={k} className="flex items-center gap-1.5"><span className={`size-3 rounded-[3px] ${CELL[k]}`} />{l} <strong className="text-[#1f1f1f]">{tally[k] ?? 0}</strong></li>)}</ul>
        </section>
        <section className="rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9]" aria-labelledby="top">
          <h2 id="top" className="font-display text-xl text-[var(--color-base)]">Top dishes today</h2>
          <ul className="mt-3 space-y-3">{live.top.map((d) => { const max = live.top[0]?.qty || 1; return <li key={d.name} className="flex items-center gap-3"><Dish src={d.image} size={40} /><span className="min-w-0 flex-1"><span className="flex justify-between text-sm font-semibold"><span className="truncate">{d.name}</span><span>{d.qty}</span></span><span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-[#f0f0f2]"><span className="block h-full rounded-full bg-gold" style={{ width: `${(d.qty / max) * 100}%` }} /></span></span></li>; })}{!live.top.length ? <li className="text-sm text-[#5f5f66]">No orders yet today.</li> : null}</ul>
        </section>
      </aside>
      {bill ? <PaymentModal bill={bill} onClose={() => setBill(null)} onPaid={(p) => { setPaid({ p, bill }); setBill(null); }} /> : null}
      {paid ? (
        <Modal onClose={() => setPaid(null)} label="Payment done" wide>
          <div className="max-h-[90dvh] overflow-y-auto rounded-[16px] bg-[#f5f5f6] p-4"><PaymentDone payment={paid.p} order={{ no: paid.p.orderNo, table: paid.bill.table, service: paid.bill.service ?? 'dine_in', placedAt: paid.bill.orders[0]?.placedAt ?? paid.p.at, items: paid.bill.lines, total: paid.bill.total }} restaurant={restaurant.name} branchLine={restaurant.branchLine} cashier={restaurant.who} sessionId={paid.bill.sessionId} onNew={() => { window.location.href = '/dashboard/pos'; }} act={act} /></div>
        </Modal>
      ) : null}
      {toast}
    </div>
  );
}
