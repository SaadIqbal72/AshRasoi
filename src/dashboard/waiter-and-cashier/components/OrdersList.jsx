'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CallBell, Check, CookingPot, ForkKnife, NotePencil, Printer, Receipt, SquaresFour, Bell, CheckCircle, Prohibit, Moped } from '@/global/components/icons';
import { setStatusAction } from '@/dashboard/waiter-and-cashier/lib/actions';
import { BTN, OrderActions } from './OrderBits';
import { PaymentDone, PaymentModal } from './Payment';
import { Modal, Pill, ReceiptPaper, SERVICE, at, rs, statusOf, timing, toneBadge, useAct, useLiveRefresh, useNow } from './ui';

const TABS = [['all', 'All'], ['open', 'Open'], ['dine_in', 'Dine in'], ['pickup', 'Takeaway'], ['delivery', 'Delivery']];
const STEPS = [['new', 'Received', Bell], ['accepted', 'Accepted', Check], ['cooking', 'Cooking', CookingPot], ['ready', 'Ready', CallBell], ['served', 'Served', ForkKnife]];

export function OrdersList({ data, filter, q, restaurant }) {
  useLiveRefresh(10000);
  const now = useNow();
  const { act, busy, toast } = useAct();
  const [selId, setSelId] = useState(data.orders[0]?.id ?? null);
  const [detail, setDetail] = useState(null);
  const [bill, setBill] = useState(null);
  const [paid, setPaid] = useState(null);
  const sel = data.orders.find((o) => o.id === selId) ?? data.orders[0];
  const ready = data.orders.find((o) => o.status === 'ready' && o.service === 'dine_in');
  const qs = (p) => { const s = new URLSearchParams(); if (p.filter && p.filter !== 'all') s.set('filter', p.filter); if (q) s.set('q', q); if (p.page > 1) s.set('page', p.page); const t = s.toString(); return `/dashboard/orders${t ? `?${t}` : ''}`; };
  const pages = Math.max(1, Math.ceil(data.count / data.limit));
  const payFor = (o) => setBill({ sessionId: o.sessionId, orderId: o.sessionId ? null : o.id, kicker: o.table ? `Table ${o.table}` : `Order ${o.no}`, title: o.customer ?? (o.table ? `Order ${o.no}` : SERVICE[o.service][0]), lines: o.items, total: o.total, order: o });

  return (
    <div className="grid gap-5 p-5 lg:p-6 xl:grid-cols-[1fr_380px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Filter" className="flex flex-wrap gap-1 rounded-full bg-white p-1 ring-1 ring-[#e6e6e9]">
            {TABS.map(([k, l]) => <Link key={k} href={qs({ filter: k })} aria-current={filter === k ? 'page' : undefined} className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${filter === k ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66] hover:text-[#1f1f1f]'}`}>{k === 'all' ? <SquaresFour className="size-4" /> : null}{l}{k === 'all' ? <span className={`rounded-full px-1.5 text-[11px] ${filter === k ? 'bg-gold text-ink' : 'bg-[#f0f0f2]'}`}>{data.counts.all}</span> : null}</Link>)}
          </nav>
          <span className="ml-auto inline-flex h-9 items-center rounded-[8px] bg-white px-3 text-sm font-semibold ring-1 ring-[#e6e6e9]">Today</span>
        </div>
        {ready ? (
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-[12px] bg-[var(--color-base)] p-4 text-cream">
            <span className="grid size-10 place-items-center rounded-[10px] bg-cream text-[var(--color-base)]"><CallBell weight="fill" className="size-5" /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold">Table {ready.table} is ready to serve</p><p className="text-sm text-blush">{ready.items.reduce((s, i) => s + i.quantity, 0)} items wait at the kitchen counter{ready.events?.accepted?.by ? ` for ${ready.events.accepted.by}` : ''}.</p></div>
            <button type="button" disabled={busy === `${ready.id}:served`} onClick={() => act(`${ready.id}:served`, () => setStatusAction(ready.id, 'served'), `Table ${ready.table} served`)} className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-cream px-4 text-sm font-semibold text-[var(--color-base)] hover:bg-gold">Mark served</button>
          </div>
        ) : null}
        {data.orders.length ? (
          <ul className="mt-4 grid gap-3 md:grid-cols-2">
            {data.orders.map((o) => { const s = statusOf(o, now); const [label, Icon] = SERVICE[o.service] ?? SERVICE.dine_in; const on = sel?.id === o.id; return (
              <li key={o.id}>
                <button type="button" onClick={() => setSelId(o.id)} onDoubleClick={() => setDetail(o)} aria-pressed={on} className={`block w-full rounded-[12px] bg-white p-4 text-left ${on ? 'ring-2 ring-[var(--color-base)]' : 'ring-1 ring-[#e6e6e9] hover:ring-[#8e8e95]'}`}>
                  <span className="flex items-start gap-3">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-[10px] font-bold ${o.table ? toneBadge(s.tone) : 'bg-[#f0f0f2] text-[#3a3a3e]'}`}>{o.table ?? <Icon className="size-5" />}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{o.table ? `Table ${o.table}` : o.customer ?? label}</span><span className="block text-xs text-[#8e8e95]">Order {o.no}</span></span>
                    <Pill s={s} />
                  </span>
                  <span className="mt-3 flex items-center gap-2 border-t border-dashed border-[#e6e6e9] pt-3 text-sm text-[#5f5f66]"><Icon className="size-4" />{label}<span>{o.items.reduce((x, i) => x + i.quantity, 0)} items</span><span>{at(o.placedAt)}</span><span className="ml-auto font-semibold text-[#1f1f1f]">{rs(o.total)}</span></span>
                </button>
              </li>); })}
          </ul>
        ) : <p className="mt-4 rounded-[12px] bg-white p-6 text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]">{q ? `No order matches “${q}”.` : 'No orders here yet today.'}</p>}
        <div className="mt-4 flex items-center justify-between text-sm text-[#5f5f66]">
          <span>Showing {data.orders.length} of {data.count}</span>
          <span className="flex gap-2">
            {data.page > 1 ? <Link href={qs({ filter, page: data.page - 1 })} className={BTN.line}>Previous</Link> : <span className={`${BTN.line} pointer-events-none opacity-40`}>Previous</span>}
            {data.page < pages ? <Link href={qs({ filter, page: data.page + 1 })} className={BTN.line}>Next</Link> : <span className={`${BTN.line} pointer-events-none opacity-40`}>Next</span>}
          </span>
        </div>
      </div>

      {sel ? (
        <aside className="rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9] xl:sticky xl:top-[102px] xl:self-start">
          <div className="flex items-center justify-between"><h2 className="font-display text-xl text-[var(--color-base)]">Receipt</h2><Pill s={statusOf(sel, now)} /></div>
          <dl className="mt-3 grid grid-cols-3 gap-2 rounded-[10px] bg-[#f5f5f6] p-3 text-center text-sm">
            <div><dt className="text-xs text-[#8e8e95]">{sel.table ? 'Table' : 'Type'}</dt><dd className="font-semibold">{sel.table ?? SERVICE[sel.service][0]}</dd></div>
            <div><dt className="text-xs text-[#8e8e95]">Guests</dt><dd className="font-semibold">{sel.guests ?? '—'}</dd></div>
            <div><dt className="text-xs text-[#8e8e95]">{sel.table ? 'Area' : 'Paid'}</dt><dd className="truncate font-semibold">{sel.table ? sel.area ?? 'Main hall' : sel.paid ? 'Yes' : 'Not yet'}</dd></div>
          </dl>
          <div className="mt-4 rounded-[12px] bg-[#ececef] p-3"><ReceiptPaper restaurant={restaurant.name} branchLine={restaurant.branchLine} order={sel} staff={sel.events?.accepted?.by ?? sel.takenBy} /></div>
          <div className="mt-4 space-y-2">
            <button type="button" onClick={() => setDetail(sel)} className={`${BTN.dark} h-11 w-full`}><Receipt className="size-4" />Open order details</button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => window.print()} className={`${BTN.line} h-11`}><Printer className="size-4" />Print receipt</button>
              <button type="button" disabled={sel.paid || sel.status === 'cancelled'} onClick={() => payFor(sel)} className={`${BTN.gold} h-11`}>{sel.paid ? 'Paid' : 'Take payment'}</button>
            </div>
          </div>
        </aside>
      ) : null}

      {detail ? <OrderDetail o={data.orders.find((x) => x.id === detail.id) ?? detail} now={now} restaurant={restaurant} act={act} busy={busy} onClose={() => setDetail(null)} onPay={(o) => { setDetail(null); payFor(o); }} /> : null}
      {bill ? <PaymentModal bill={bill} onClose={() => setBill(null)} onPaid={(p) => { setPaid({ p, order: bill.order }); setBill(null); }} /> : null}
      {paid ? <Modal onClose={() => setPaid(null)} label="Payment done" wide><div className="max-h-[90dvh] overflow-y-auto rounded-[16px] bg-[#f5f5f6] p-4"><PaymentDone payment={paid.p} order={paid.order} restaurant={restaurant.name} branchLine={restaurant.branchLine} cashier={restaurant.who} sessionId={paid.order.sessionId} onNew={() => { window.location.href = '/dashboard/pos'; }} act={act} /></div></Modal> : null}
      {toast}
    </div>
  );
}

/** Order details: the time line on the left (maroon), the receipt on the right. */
function OrderDetail({ o, now, restaurant, act, busy, onClose, onPay }) {
  const s = statusOf(o, now);
  const t = timing(o, now);
  const delivery = o.service === 'delivery';
  const steps = delivery ? [STEPS[0], STEPS[1], STEPS[3], ['on_the_way', 'On the way', Moped], ['delivered', 'Delivered', CheckCircle]] : STEPS;
  const order = steps.map((x) => x[0]);
  const here = o.status === 'cancelled' ? -1 : Math.max(order.indexOf(o.status), 0);
  return (
    <Modal onClose={onClose} label={`Order ${o.no}`} wide>
      <div className="grid max-h-[92dvh] overflow-hidden overflow-y-auto rounded-[16px] bg-white md:grid-cols-[300px_1fr]">
        <div className="flex flex-col bg-[var(--color-base)] p-6 text-cream">
          <p className="text-xs text-blush">Order {o.no}</p>
          <p className="font-display text-[1.875rem] leading-tight">{o.table ? `Table ${o.table}` : o.customer ?? SERVICE[o.service][0]}</p>
          <div className={`mt-4 rounded-[12px] p-4 ${s.tone === 'late' || s.tone === 'new' ? 'bg-[#d92b20]' : s.tone === 'green' ? 'bg-[#1c7549]' : s.tone === 'grey' ? 'bg-[var(--color-raise)]' : 'bg-[#b8651a]'}`}><p className="font-display text-2xl">{s.label}</p><p className="text-xs text-white/85">{['accepted', 'cooking'].includes(o.status) ? `Ready around ${at(t.due)}` : o.status === 'new' ? `Came in at ${at(o.placedAt)}` : `Order ${o.no}`}</p></div>
          {o.status === 'cancelled' ? <p className="mt-5 flex items-center gap-2 text-sm"><Prohibit className="size-5" />Cancelled{o.events?.cancelled?.by ? ` by ${o.events.cancelled.by}` : ''}</p> : (
            <ol className="mt-5 space-y-4">
              {steps.map(([k, l, I], i) => { const e = o.events?.[k]; const done = i < here || (i === here && ['served', 'delivered'].includes(o.status)); const on = i === here && !done; return (
                <li key={k} aria-current={on ? 'step' : undefined} className="flex gap-3">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? 'bg-[#1c7549] text-white' : on ? 'bg-[#d92b20] text-white ring-4 ring-white/20' : 'bg-white/10 text-blush'}`}>{done ? <Check weight="bold" className="size-4" /> : <I className="size-4" />}</span>
                  <span><span className={`block text-sm ${on || done ? 'font-semibold text-cream' : 'text-blush'}`}>{l}</span><span className="block text-xs text-blush">{e ? `${at(e.at)}${e.by ? ` by ${e.by}` : k === 'new' && o.channel === 'qr_table' ? ' by QR code' : ''}` : on ? 'Now' : ''}</span></span>
                </li>); })}
            </ol>
          )}
          {o.note ? <p className="mt-auto flex items-center gap-2 rounded-[10px] bg-white/10 p-3 pt-3 text-sm"><NotePencil className="size-4" />{o.note}</p> : null}
          {o.address ? <p className="mt-3 rounded-[10px] bg-white/10 p-3 text-sm">{o.address}{o.phone ? `, ${o.phone}` : ''}{o.rider ? `. Rider ${o.rider}` : ''}</p> : null}
        </div>
        <div className="flex flex-col gap-4 bg-[#f5f5f6] p-5">
          <ReceiptPaper restaurant={restaurant.name} branchLine={restaurant.branchLine} order={o} staff={o.events?.accepted?.by ?? o.takenBy} />
          <div className="mt-auto grid grid-cols-2 gap-2">
            <button type="button" onClick={() => window.print()} className={`${BTN.line} h-11`}><Printer className="size-4" />Print receipt</button>
            <div className="[&>div]:grid [&>div]:grid-cols-2 [&_button]:h-11 [&_button]:w-full">{['served', 'delivered', 'cancelled'].includes(o.status) ? (!o.paid && o.status !== 'cancelled' ? <button type="button" onClick={() => onPay(o)} className={`${BTN.gold} h-11 w-full`}>Take payment</button> : <span className={`${BTN.line} pointer-events-none h-11 w-full opacity-60`}>{o.paid ? 'Paid' : 'Closed'}</span>) : <OrderActions o={o} act={act} busy={busy} compact />}</div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
