'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Bell, CallBell, CheckCircle, ForkKnife, NotePencil, Plus, Receipt, X } from '@/global/components/icons';
import { FloorMap3D } from '@/global/components/floor/FloorMap3D';
import { answerCallAction, freeTableAction } from '@/dashboard/waiter-and-cashier/lib/actions';
import { BTN, OrderActions, OrderCard } from './OrderBits';
import { PaymentDone, PaymentModal } from './Payment';
import { Dish, Modal, at, rs, statusOf, timing, useAct, useLiveRefresh, useNow } from './ui';

const OPEN = ['new', 'accepted', 'cooking', 'ready'];
const RANK = { late: 0, new: 1, green: 2, cooking: 3, grey: 4, blue: 5 };

/** What each table shows on the map: the most urgent order there, a call, or free. */
function tableState(t, orders, now) {
  const mine = orders.filter((o) => o.sessionId && o.sessionId === t.sessionId);
  const open = mine.filter((o) => OPEN.includes(o.status)).map((o) => ({ o, s: statusOf(o, now) })).sort((a, b) => RANK[a.s.tone] - RANK[b.s.tone]);
  return { mine, top: open[0] ?? null, seated: !!t.sessionId };
}

export function LiveFloor({ live, restaurant }) {
  useLiveRefresh();
  const now = useNow();
  const { act, busy, toast } = useAct();
  const levels = useMemo(() => [...new Set(live.tables.map((t) => t.level))].sort(), [live.tables]);
  const [level, setLevel] = useState(levels[0] ?? 0);
  const states = useMemo(() => Object.fromEntries(live.tables.map((t) => [t.number, tableState(t, live.orders, now)])), [live, now]);
  const firstBusy = live.tables.find((t) => states[t.number]?.top) ?? live.tables.find((t) => t.sessionId);
  const [sel, setSel] = useState(firstBusy?.number ?? null);
  const [bill, setBill] = useState(null);
  const [paid, setPaid] = useState(null);

  const onLevel = live.tables.filter((t) => t.level === level);
  const mapTables = onLevel.map((t) => ({ number: t.number, seats: t.seats, area: t.area, floorId: String(t.level), status: t.sessionId ? 'seated' : t.reservedFor ? 'reserved' : 'free', reservedFor: t.reservedFor ?? undefined }));
  const count = (f) => live.orders.filter(f).length;
  const legend = [['New', 'bg-[#d92b20]', count((o) => o.status === 'new')], ['Cooking', 'bg-[#f0803c]', count((o) => ['accepted', 'cooking'].includes(o.status))], ['Ready', 'bg-[#1c7549]', count((o) => o.status === 'ready')], ['Dining', 'bg-[var(--color-base)]', live.tables.filter((t) => t.sessionId).length], ['Free', 'bg-[#d5d5da]', live.tables.filter((t) => !t.sessionId).length]];
  const ready = live.orders.find((o) => o.status === 'ready' && o.table);
  const t = live.tables.find((x) => x.number === sel);
  const st = t ? states[t.number] : null;
  const openOrders = live.orders.filter((o) => OPEN.includes(o.status)).sort((a, b) => RANK[statusOf(a, now).tone] - RANK[statusOf(b, now).tone]);

  const tag = (mt, selected) => {
    const s = states[mt.number];
    const lt = live.tables.find((x) => x.number === mt.number);
    const ring = selected ? 'ring-2 ring-gold ring-offset-2 ring-offset-transparent' : '';
    let body;
    if (s?.top) {
      const tone = s.top.s.tone;
      const c = tone === 'late' || tone === 'new' ? 'bg-[#d92b20] text-white' : tone === 'green' ? 'bg-[#1c7549] text-white' : 'bg-white text-[#1f1f1f]';
      body = <span className={`flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-xs font-semibold shadow-md ${c} ${ring}`}><span className={`grid size-5 place-items-center rounded-full text-[10px] font-bold ${tone === 'cooking' ? 'bg-[var(--color-base)] text-cream' : 'bg-white/25'}`}>{mt.number}</span>{tone === 'cooking' ? <span className="size-1.5 rounded-full bg-[#f0803c]" /> : null}{s.top.s.label}</span>;
    } else if (lt?.waiterCalled) body = <span className={`flex items-center gap-1 rounded-full bg-gold py-1 pl-1 pr-2.5 text-xs font-semibold text-ink shadow-md ${ring}`}><span className="grid size-5 place-items-center rounded-full bg-ink text-[10px] text-gold">{mt.number}</span><Bell weight="fill" className="size-3.5" />Calling</span>;
    else if (s?.seated) body = <span className={`grid size-6 place-items-center rounded-full bg-[var(--color-base)] text-[11px] font-bold text-cream shadow ${ring}`}>{mt.number}</span>;
    else if (mt.status === 'reserved') body = <span className={`rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-[var(--color-base)] shadow ${ring}`}>{mt.number} Reserved {mt.reservedFor}</span>;
    else body = <span className={`rounded-full bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-[#3a3a3e] shadow ${ring}`}>{mt.number} Free</span>;
    return <button type="button" onClick={() => setSel(mt.number)} aria-pressed={selected} aria-label={`Table ${mt.number}`} className="block whitespace-nowrap">{body}</button>;
  };

  // guests left (or the bill is paid): take them off the table so the next guests can scan
  const clear = (table) => act('free', () => freeTableAction(table.sessionId), `Table ${table.number} is free`);

  const openBill = (table) => {
    const s = states[table.number];
    const orders = s.mine.filter((o) => o.status !== 'cancelled');
    setBill({ sessionId: table.sessionId, kicker: `Table ${table.number}`, title: `${orders.length} ${orders.length === 1 ? 'order' : 'orders'}`, lines: orders.flatMap((o) => o.items), total: orders.reduce((x, o) => x + o.total, 0), table: table.number, orders });
  };

  return (
    <div className="space-y-5 p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div role="tablist" aria-label="Floors" className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-[#e6e6e9]">
          {levels.map((l) => { const n = live.tables.filter((x) => x.level === l); return <button key={l} role="tab" aria-selected={level === l} onClick={() => setLevel(l)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${level === l ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66] hover:text-[#1f1f1f]'}`}>{n[0]?.floor ?? `Floor ${l}`} <span className={`ml-1 rounded-full px-1.5 text-[11px] ${level === l ? 'bg-gold text-ink' : 'bg-[#f0f0f2]'}`}>{n.filter((x) => x.sessionId).length}/{n.length}</span></button>; })}
        </div>
        <ul className="ml-auto flex flex-wrap gap-3 text-xs text-[#5f5f66]">{legend.map(([l, c, n]) => <li key={l} className="flex items-center gap-1.5"><span className={`size-2 rounded-full ${c}`} />{l} <strong className="text-[#1f1f1f]">{n}</strong></li>)}</ul>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="relative isolate min-h-[460px] overflow-hidden rounded-[16px] bg-[var(--color-base)] ring-1 ring-[#e6e6e9]">
          <FloorMap3D level={level} tables={mapTables} selected={sel} onSelect={setSel} renderTag={tag} className="h-[520px] xl:h-full xl:min-h-[560px]" />
          {ready ? <button type="button" onClick={() => { setLevel(live.tables.find((x) => x.number === ready.table)?.level ?? level); setSel(ready.table); }} className="absolute left-4 top-4 z-[1100] flex items-center gap-3 rounded-[10px] bg-[var(--color-deep)]/95 px-4 py-2.5 text-left text-cream shadow-lg ring-1 ring-gold/40"><CallBell weight="fill" className="size-5 text-gold" /><span><span className="block text-sm font-semibold">Table {ready.table} is ready</span><span className="block text-xs text-blush">Order {ready.no}, ready at {at(ready.events?.ready?.at)}</span></span></button> : null}
        </div>

        <aside aria-live="polite" className="rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9]">
          {!t ? <p className="py-10 text-center text-sm text-[#5f5f66]">Tap a table on the map.</p> : (
            <>
              <div className="flex items-start justify-between"><div><h2 className="font-display text-2xl text-[var(--color-base)]">Table {t.number}</h2><p className="text-xs text-[#5f5f66]">{t.area}, {t.seats} seats{t.openedAt ? `, since ${at(t.openedAt)}` : ''}</p></div><button type="button" onClick={() => setSel(null)} aria-label="Close" className="grid size-8 place-items-center rounded-full hover:bg-[#f5f5f6]"><X className="size-4" /></button></div>
              {t.waiterCalled ? <div className="mt-4 flex items-center gap-3 rounded-[10px] bg-[#fbf3e1] p-3"><Bell weight="fill" className="size-5 text-[#8a6a12]" /><span className="flex-1 text-sm font-semibold text-[#6b520e]">They called the waiter</span><button type="button" disabled={busy === 'call'} onClick={() => act('call', () => answerCallAction(t.sessionId), 'They know you are coming')} className={BTN.dark}>On my way</button></div> : null}
              {t.billAsked ? <p className="mt-3 rounded-[10px] bg-[#e3f4eb] p-3 text-sm font-semibold text-[#1c7549]">They asked for the bill</p> : null}
              {st?.top ? (() => { const o = st.top.o, s = st.top.s, tm = timing(o, now); return (
                <div className={`mt-4 rounded-[10px] p-3 ${s.tone === 'late' ? 'bg-[#fdecea]' : s.tone === 'green' ? 'bg-[#e3f4eb]' : 'bg-[#fff6e5]'}`}>
                  <div className="flex justify-between text-sm font-semibold"><span>{s.label}</span><span className="text-xs font-medium text-[#5f5f66]">{o.status === 'new' ? `Sent ${at(o.placedAt)}` : `Ready ${at(tm.due)}`}</span></div>
                  <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-white"><span className={`block h-full ${s.tone === 'late' ? 'bg-[#d92b20]' : s.tone === 'green' ? 'bg-[#1c7549]' : 'bg-[#f0803c]'}`} style={{ width: `${o.status === 'ready' ? 100 : tm.progress * 100}%` }} /></div>
                </div>); })() : null}
              {st?.mine.length ? (
                <>
                  <ul className="mt-4 space-y-2.5">{st.mine.flatMap((o) => o.items.map((i) => ({ ...i, o }))).map((i) => <li key={i.id} className="flex items-center gap-3 text-sm"><Dish src={i.image} size={36} /><span className="min-w-0 flex-1 truncate">{i.name}{i.options ? <span className="block truncate text-[11px] text-[#8e8e95]">{i.options}</span> : null}</span><span className="font-semibold">{i.quantity}×</span></li>)}</ul>
                  {st.mine.filter((o) => o.note).map((o) => <p key={o.id} className="mt-3 flex items-center gap-2 rounded-[8px] bg-[#f5f5f6] px-3 py-2 text-xs"><NotePencil className="size-4" />{o.note}</p>)}
                  <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-[#e6e6e9] pt-3"><span className="text-sm text-[#5f5f66]">{st.mine.length > 1 ? `${st.mine.length} orders` : `Order ${st.mine[0].no}`}</span><span className="font-display text-2xl">{rs(st.mine.filter((o) => o.status !== 'cancelled').reduce((x, o) => x + o.total, 0))}</span></div>
                  {st.top ? <div className="mt-3 [&_button]:w-full [&>div]:grid [&>div]:grid-cols-1"><OrderActions o={st.top.o} act={act} busy={busy} compact /></div> : null}
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Link href={`/dashboard/pos?table=${t.number}`} className={BTN.line}><Plus className="size-4" />Add dish</Link>
                    {t.paid || !st.mine.some((o) => o.status !== 'cancelled')
                      ? <button type="button" disabled={busy === 'free'} onClick={() => clear(t)} className={BTN.line}><CheckCircle className="size-4" />Clear table</button>
                      : <button type="button" onClick={() => openBill(t)} className={BTN.line}><Receipt className="size-4" />Take bill</button>}
                  </div>
                </>
              ) : (
                <div className="mt-6 text-center">
                  <ForkKnife className="mx-auto size-10 text-[#d5d5da]" />
                  <p className="mt-2 text-sm text-[#5f5f66]">{t.sessionId ? 'Guests are seated, nothing ordered yet.' : t.reservedFor ? `Reserved for ${t.reservedFor}.` : 'Free right now.'}</p>
                  <Link href={`/dashboard/pos?table=${t.number}`} className={`${BTN.gold} mt-4 w-full`}><Plus weight="bold" className="size-4" />Start an order</Link>
                  {t.sessionId ? <button type="button" disabled={busy === 'free'} onClick={() => clear(t)} className={`${BTN.line} mt-2 w-full`}><CheckCircle className="size-4" />Guests left, clear table</button> : null}
                </div>
              )}
            </>
          )}
        </aside>
      </div>

      <section aria-labelledby="open-orders">
        <div className="flex items-center justify-between"><h2 id="open-orders" className="font-display text-xl text-[var(--color-base)]">Open orders</h2><span className="flex items-center gap-3 text-sm text-[#5f5f66]">{openOrders.length} open, {openOrders.filter((o) => o.status === 'new').length} wait for you<Link href="/dashboard/live-tables/orders" className={BTN.line}>See all as cards</Link></span></div>
        {openOrders.length ? <div className="mt-3 grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">{openOrders.slice(0, 4).map((o) => <OrderCard key={o.id} o={o} act={act} busy={busy} maxItems={3} onOpen={() => { const tb = live.tables.find((x) => x.number === o.table); if (tb) { setLevel(tb.level); setSel(tb.number); } }} />)}</div>
          : <p className="mt-3 flex items-center gap-2 rounded-[12px] bg-white p-5 text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]"><CheckCircle weight="fill" className="size-5 text-[#1c7549]" />All caught up. New QR orders show here by themselves.</p>}
      </section>
      {bill ? <PaymentModal bill={bill} onClose={() => setBill(null)} onPaid={(p) => { setPaid({ p, bill }); setBill(null); }} /> : null}
      {paid ? <PaidSheet paid={paid} restaurant={restaurant} onClose={() => setPaid(null)} act={act} /> : null}
      {toast}
    </div>
  );
}

function PaidSheet({ paid, restaurant, onClose, act }) {
  const { p, bill } = paid;
  const order = { no: p.orderNo, table: bill.table, service: 'dine_in', placedAt: bill.orders[0]?.placedAt ?? p.at, items: bill.lines, total: bill.total };
  return (
    <Modal onClose={onClose} label="Payment done" wide>
      <div className="max-h-[90dvh] overflow-y-auto rounded-[16px] bg-[#f5f5f6] p-4"><PaymentDone payment={p} order={order} restaurant={restaurant.name} branchLine={restaurant.branchLine} cashier={restaurant.who} sessionId={bill.sessionId} onNew={() => { window.location.href = '/dashboard/pos'; }} act={act} /></div>
    </Modal>
  );
}
