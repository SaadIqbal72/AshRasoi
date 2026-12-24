'use client';
import { useEffect, useMemo, useState } from 'react';
import { CreditCard, ForkKnife, Minus, Moped, Pause, PaperPlaneTilt, Pepper, Plus, ShoppingBag, SquaresFour, Star, Trash, X } from '@/global/components/icons';
import { posOrderAction } from '@/dashboard/waiter-and-cashier/lib/actions';
import { BTN } from './OrderBits';
import { PaymentDone, PaymentModal } from './Payment';
import { Modal, rs, useAct } from './ui';

const newId = () => crypto.randomUUID();
const SPICE = ['Mild', 'Normal', 'Hot'];
const HELD = 'restora-held-orders';
const readHeld = () => { try { return JSON.parse(localStorage.getItem(HELD) ?? '[]'); } catch { return []; } };

/** Point of sale: pick dishes, send to the kitchen, take the payment, print the receipt. */
export function Pos({ menu, tables, startTable, q, restaurant }) {
  const { act, busy, toast } = useAct();
  const [cat, setCat] = useState('all');
  const [service, setService] = useState('dine_in');
  const [table, setTable] = useState(startTable ?? null);
  const [guests, setGuests] = useState(2);
  const [who, setWho] = useState({ customer: '', phone: '', address: '' });
  const [lines, setLines] = useState([]);
  const [note, setNote] = useState('');
  const [edit, setEdit] = useState(null);
  const [pick, setPick] = useState(!startTable);
  const [held, setHeld] = useState([]);
  const [showHeld, setShowHeld] = useState(false);
  const [bill, setBill] = useState(null);
  const [done, setDone] = useState(null);
  const [err, setErr] = useState('');
  const [req, setReq] = useState(newId);
  useEffect(() => setHeld(readHeld()), []);

  const item = (id) => menu.items.find((m) => m.id === id);
  const unit = (l) => { const m = item(l.itemId); return (m?.price ?? 0) + (m?.groups.flatMap((g) => g.options).filter((o) => l.optionIds.includes(o.id)).reduce((s, o) => s + o.price, 0) ?? 0); };
  const total = lines.reduce((s, l) => s + unit(l) * l.quantity, 0);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const inTicket = (id) => lines.filter((l) => l.itemId === id).reduce((s, l) => s + l.quantity, 0);
  const shown = useMemo(() => menu.items.filter((m) => (cat === 'all' || m.categoryId === cat) && (!q || m.name.toLowerCase().includes(q.toLowerCase()))), [menu.items, cat, q]);

  const defaults = (m) => m.groups.filter((g) => g.required).map((g) => g.options[0]?.id).filter(Boolean);
  const add = (m) => {
    if (!m.available) return;
    const ids = defaults(m);
    setLines((ls) => { const k = ls.findIndex((l) => l.itemId === m.id && !l.extra && l.optionIds.join() === ids.join()); if (k >= 0) return ls.map((l, i) => (i === k ? { ...l, quantity: l.quantity + 1 } : l)); return [...ls, { key: newId(), itemId: m.id, optionIds: ids, quantity: 1, extra: '' }]; });
  };
  const setQty = (key, qn) => setLines((ls) => (qn < 1 ? ls.filter((l) => l.key !== key) : ls.map((l) => (l.key === key ? { ...l, quantity: Math.min(50, qn) } : l))));
  const reset = () => { setLines([]); setNote(''); setWho({ customer: '', phone: '', address: '' }); setReq(newId()); setErr(''); };

  const check = () => {
    if (!lines.length) return 'Add at least one dish';
    if (service === 'dine_in' && !table) return 'Pick a table';
    if (service === 'delivery' && who.address.trim().length < 5) return 'Write the delivery address';
    return '';
  };
  const send = async (thenPay) => {
    const e = check(); setErr(e); if (e) return null;
    const r = await act('send', () => posOrderAction({ requestId: req, service, table, guests, items: lines.map(({ itemId, optionIds, quantity, extra }) => ({ itemId, optionIds, quantity, extra })), note, ...who }), thenPay ? null : 'Sent to the kitchen');
    if (!r?.ok) return null;
    const o = r.data;
    if (!thenPay) { reset(); return o; }
    setBill({ sessionId: o.sessionId, orderId: o.sessionId ? null : o.id, kicker: o.table ? `Table ${o.table}` : `Order ${o.no}`, title: o.table ? `${restaurant.who}, ${guests} guests` : (o.customer || (service === 'pickup' ? 'Takeaway' : 'Delivery')), lines: o.items, total: o.total, order: o });
    return o;
  };
  const hold = () => {
    if (!lines.length) return;
    const h = [{ id: newId(), at: Date.now(), service, table, guests, who, lines, note }, ...readHeld()].slice(0, 12);
    localStorage.setItem(HELD, JSON.stringify(h)); setHeld(h); reset();
  };
  const restore = (h) => {
    setService(h.service); setTable(h.table); setGuests(h.guests); setWho(h.who); setLines(h.lines.filter((l) => item(l.itemId))); setNote(h.note ?? '');
    const rest = readHeld().filter((x) => x.id !== h.id); localStorage.setItem(HELD, JSON.stringify(rest)); setHeld(rest); setShowHeld(false);
  };

  if (done) return (
    <div className="p-5 lg:p-6">
      <PaymentDone payment={done.p} order={{ ...done.order, total: done.order.total }} restaurant={restaurant.name} branchLine={restaurant.branchLine} cashier={restaurant.who} sessionId={done.order.sessionId} act={act}
        onNew={() => { setDone(null); reset(); setTable(null); setPick(true); }} onAgain={() => setDone(null)} />
      {toast}
    </div>
  );

  const tbl = tables.find((t) => t.number === table);
  return (
    <div className="grid gap-5 p-5 lg:p-6 xl:grid-cols-[1fr_380px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Menu" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-white p-1 ring-1 ring-[#e6e6e9] [scrollbar-width:none]">
            <button role="tab" aria-selected={cat === 'all'} onClick={() => setCat('all')} className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold ${cat === 'all' ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66]'}`}><SquaresFour className="size-4" />All <span className={`rounded-full px-1.5 text-[11px] ${cat === 'all' ? 'bg-gold text-ink' : 'bg-[#f0f0f2]'}`}>{menu.items.length}</span></button>
            {menu.categories.filter((c) => menu.items.some((m) => m.categoryId === c.id)).map((c) => <button key={c.id} role="tab" aria-selected={cat === c.id} onClick={() => setCat(c.id)} className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${cat === c.id ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66] hover:text-[#1f1f1f]'}`}>{c.name}</button>)}
          </div>
          <button type="button" onClick={() => setShowHeld(true)} className={BTN.line}><Pause className="size-4" />Held orders, {held.length}</button>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
          {shown.map((m) => { const n = inTicket(m.id); return (
            <li key={m.id}>
              <button type="button" onClick={() => add(m)} disabled={!m.available} className={`group flex w-full flex-col overflow-hidden rounded-[12px] bg-white p-2 text-left transition-shadow disabled:opacity-55 ${n ? 'ring-2 ring-[var(--color-base)]' : 'ring-1 ring-[#e6e6e9] hover:ring-[#8e8e95]'}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <span className="relative block aspect-[4/3] overflow-hidden rounded-[8px] bg-[#f0f0f2]">{m.image ? <img src={m.image} alt="" className="size-full object-cover transition-transform group-hover:scale-105" /> : null}{!m.available ? <span className="absolute inset-x-2 bottom-2 rounded-full bg-white/95 py-0.5 text-center text-[11px] font-semibold text-[#b82118]">Sold out</span> : null}</span>
                <span className="mt-2 flex items-end gap-2 px-1 pb-1"><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{m.name}</span><span className="text-sm font-semibold text-[#8a6a12]">{rs(m.price)}</span></span>
                  {n ? <span className="grid size-8 place-items-center rounded-[8px] bg-[var(--color-base)] text-sm font-bold text-cream">{n}</span> : <span className="grid size-8 place-items-center rounded-[8px] bg-[#fbf3e1] text-[#8a6a12]"><Plus weight="bold" className="size-4" /></span>}</span>
              </button>
            </li>); })}
          {!shown.length ? <li className="col-span-full rounded-[12px] bg-white p-6 text-sm text-[#5f5f66]">No dish matches “{q}”.</li> : null}
        </ul>
      </div>

      <aside className="flex flex-col rounded-[16px] bg-white p-4 ring-1 ring-[#e6e6e9] xl:sticky xl:top-[102px] xl:max-h-[calc(100dvh-122px)]">
        <div role="radiogroup" aria-label="Order type" className="grid grid-cols-3 gap-1 rounded-full bg-[#f5f5f6] p-1">
          {[['dine_in', 'Dine in', ForkKnife], ['pickup', 'Takeaway', ShoppingBag], ['delivery', 'Delivery', Moped]].map(([k, l, I]) => <button key={k} role="radio" aria-checked={service === k} onClick={() => { setService(k); if (k === 'dine_in' && !table) setPick(true); }} className={`flex items-center justify-center gap-1.5 rounded-full py-1.5 text-sm font-semibold ${service === k ? 'bg-white text-[var(--color-base)] shadow ring-1 ring-[#e6e6e9]' : 'text-[#5f5f66]'}`}><I className="size-4" />{l}{k === 'dine_in' && table ? <span className="rounded-full bg-[var(--color-base)] px-1.5 text-[11px] text-cream">{table}</span> : null}</button>)}
        </div>
        {service === 'dine_in' ? (
          <div className="mt-4 flex items-center justify-between"><div><p className="font-display text-xl text-[var(--color-base)]">{table ? `Table ${table}` : 'No table yet'}</p><p className="text-xs text-[#5f5f66]">{table ? `${guests} guests${tbl?.sessionId ? ', already seated' : ''}, ${restaurant.who}` : 'Pick where they sit'}</p></div><button type="button" onClick={() => setPick(true)} className={BTN.line}>{table ? 'Change' : 'Pick table'}</button></div>
        ) : (
          <div className="mt-4 grid gap-2">
            <div className="grid grid-cols-2 gap-2"><input aria-label="Guest name" value={who.customer} onChange={(e) => setWho({ ...who, customer: e.target.value })} placeholder="Guest name" className="h-10 rounded-[8px] border border-[#d5d5da] px-3 text-sm" /><input aria-label="Phone" inputMode="tel" value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value })} placeholder="0300 555 0164" className="h-10 rounded-[8px] border border-[#d5d5da] px-3 text-sm" /></div>
            {service === 'delivery' ? <input aria-label="Delivery address" value={who.address} onChange={(e) => setWho({ ...who, address: e.target.value })} placeholder="House, street, area" className="h-10 rounded-[8px] border border-[#d5d5da] px-3 text-sm" /> : null}
          </div>
        )}
        <ul className="mt-4 min-h-[120px] flex-1 space-y-3 overflow-y-auto border-t border-[#f0f0f2] pt-3">
          {lines.map((l) => { const m = item(l.itemId); const names = m?.groups.flatMap((g) => g.options).filter((o) => l.optionIds.includes(o.id)).map((o) => o.name.split(',')[0]); return (
            <li key={l.key} className="flex items-center gap-3">
              <button type="button" onClick={() => setEdit(l)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {m?.image ? <img src={m.image} alt="" className="size-11 rounded-[8px] object-cover" /> : <span className="size-11 rounded-[8px] bg-[#f0f0f2]" />}
                <span className="min-w-0"><span className="block truncate text-sm font-semibold">{m?.name}</span><span className="block truncate text-[11px] text-[#8e8e95]">{[...(names ?? []), l.extra].filter(Boolean).join(', ') || 'Tap to change'}</span><span className="text-xs font-semibold text-[#8a6a12]">{rs(unit(l) * l.quantity)}</span></span>
              </button>
              <span className="flex items-center gap-1"><button type="button" aria-label={`One less ${m?.name}`} onClick={() => setQty(l.key, l.quantity - 1)} className="grid size-8 place-items-center rounded-full ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]"><Minus className="size-3.5" /></button><span className="w-6 text-center text-sm font-semibold" aria-live="polite">{l.quantity}</span><button type="button" aria-label={`One more ${m?.name}`} onClick={() => setQty(l.key, l.quantity + 1)} className="grid size-8 place-items-center rounded-full ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]"><Plus className="size-3.5" /></button></span>
            </li>); })}
          {!lines.length ? <li className="py-8 text-center text-sm text-[#8e8e95]">Tap a dish to add it.</li> : null}
        </ul>
        <label className="mt-3 block text-xs font-medium text-[#5f5f66]">Note for the kitchen<input value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} placeholder="Birthday, bring the cake last" className="mt-1 h-9 w-full rounded-[8px] border border-[#d5d5da] px-3 text-sm text-[#1f1f1f]" /></label>
        <div className="mt-3 rounded-[10px] bg-[#f5f5f6] p-3 text-sm">
          <div className="flex justify-between text-[#5f5f66]"><span>{count} items, tax included</span><span>{rs(total)}</span></div>
          <div className="mt-2 flex items-baseline justify-between"><span className="font-semibold">Total</span><span className="font-display text-[1.75rem] leading-none">{rs(total)}</span></div>
        </div>
        {err ? <p role="alert" className="mt-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={hold} disabled={!lines.length} className={`${BTN.line} h-11`}><Pause className="size-4" />Hold</button>
          <button type="button" onClick={() => send(false)} disabled={busy === 'send'} className={`${BTN.line} h-11`}><PaperPlaneTilt className="size-4" />Send to kitchen</button>
        </div>
        <button type="button" onClick={() => send(true)} disabled={busy === 'send'} className={`${BTN.dark} mt-2 h-12 w-full text-[1rem]`}><CreditCard className="size-5" />{busy === 'send' ? 'One moment…' : 'Take payment'}</button>
      </aside>

      {edit ? <EditLine line={edit} item={item(edit.itemId)} onClose={() => setEdit(null)} onSave={(n) => { setLines((ls) => ls.map((l) => (l.key === n.key ? n : l)).filter((l) => l.quantity > 0)); setEdit(null); }} /> : null}
      {pick ? <TablePicker tables={tables} value={table} guests={guests} onClose={() => setPick(false)} onPick={(t, g) => { setTable(t); setGuests(g); setService('dine_in'); setPick(false); }} /> : null}
      {showHeld ? (
        <Modal onClose={() => setShowHeld(false)} label="Held orders">
          <div className="rounded-[16px] bg-white p-5"><h2 className="font-display text-2xl text-[var(--color-base)]">Held orders</h2>
            {held.length ? <ul className="mt-4 divide-y divide-[#f0f0f2]">{held.map((h) => <li key={h.id} className="flex items-center gap-3 py-3"><span className="flex-1 text-sm"><span className="block font-semibold">{h.table ? `Table ${h.table}` : h.who?.customer || (h.service === 'pickup' ? 'Takeaway' : 'Delivery')}</span><span className="text-xs text-[#5f5f66]">{h.lines.reduce((s, l) => s + l.quantity, 0)} items, held at {new Date(h.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })}</span></span><button type="button" onClick={() => restore(h)} className={BTN.dark}>Open</button></li>)}</ul> : <p className="mt-3 text-sm text-[#5f5f66]">Nothing on hold. Press Hold to keep an order for later.</p>}
          </div>
        </Modal>
      ) : null}
      {bill ? <PaymentModal bill={bill} onClose={() => { setBill(null); reset(); }} onPaid={(p) => { setDone({ p, order: bill.order }); setBill(null); }} /> : null}
      {toast}
    </div>
  );
}

/** Change one line: portion, spice, a note, how many. */
function EditLine({ line, item, onClose, onSave }) {
  const [ids, setIds] = useState(line.optionIds);
  const [qty, setQty] = useState(line.quantity);
  const parts = (line.extra || '').split(', ');
  const [spice, setSpice] = useState(SPICE.find((s) => parts.includes(s)) ?? 'Normal');
  const [note, setNote] = useState(parts.filter((p) => !SPICE.includes(p)).join(', '));
  if (!item) return null;
  const price = (item.price + item.groups.flatMap((g) => g.options).filter((o) => ids.includes(o.id)).reduce((s, o) => s + o.price, 0)) * qty;
  const pickOpt = (g, o) => setIds((cur) => (g.required ? [...cur.filter((x) => !g.options.some((y) => y.id === x)), o.id] : cur.includes(o.id) ? cur.filter((x) => x !== o.id) : [...cur, o.id]));
  return (
    <Modal onClose={onClose} label={`Change ${item.name}`}>
      <div className="overflow-hidden rounded-[16px] bg-white">
        <div className="flex items-center gap-4 bg-[var(--color-base)] p-5 text-cream">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {item.image ? <img src={item.image} alt="" className="size-20 rounded-full object-cover ring-4 ring-cream" /> : null}
          <div><h2 className="font-display text-2xl">{item.name}</h2><p className="flex items-center gap-2 text-sm text-blush"><span className="font-semibold text-cream">{rs(item.price)}</span>{item.rating ? <><Star weight="fill" className="size-4 text-gold" />{item.rating} from {item.ratings} guests</> : null}</p></div>
        </div>
        <div className="space-y-5 p-5">
          {item.groups.map((g) => (
            <fieldset key={g.id}><legend className="mb-2 text-sm font-semibold">{g.name}</legend>
              <div className="grid grid-cols-2 gap-2">{g.options.map((o) => { const on = ids.includes(o.id); return <button key={o.id} type="button" aria-pressed={on} onClick={() => pickOpt(g, o)} className={`rounded-[10px] px-3 py-2.5 text-left text-sm ${on ? 'bg-[#fbf3e1] ring-2 ring-gold' : 'ring-1 ring-[#e6e6e9] hover:ring-[#8e8e95]'}`}><span className="block font-semibold">{o.name}</span><span className="text-xs text-[#5f5f66]">{o.price ? `+ ${rs(o.price)}` : 'No extra'}</span></button>; })}</div>
            </fieldset>
          ))}
          <fieldset><legend className="mb-2 text-sm font-semibold">Spice level</legend>
            <div role="radiogroup" className="grid grid-cols-3 gap-1 rounded-full bg-[#f5f5f6] p-1">{SPICE.map((s) => <button key={s} type="button" role="radio" aria-checked={spice === s} onClick={() => setSpice(s)} className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-sm font-semibold ${spice === s ? 'bg-white text-[var(--color-base)] shadow ring-1 ring-[#e6e6e9]' : 'text-[#5f5f66]'}`}>{s === 'Hot' || s === 'Normal' ? <Pepper className="size-4" /> : null}{s}</button>)}</div>
          </fieldset>
          <label className="block text-sm font-semibold">Note for the kitchen<input value={note} onChange={(e) => setNote(e.target.value.slice(0, 60))} placeholder="Less oil" className="mt-2 h-11 w-full rounded-[10px] border border-[#d5d5da] px-3 text-sm font-normal" /></label>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1"><button type="button" aria-label="One less" onClick={() => setQty((x) => Math.max(1, x - 1))} className="grid size-9 place-items-center rounded-full ring-1 ring-[#d5d5da]"><Minus className="size-4" /></button><span className="w-8 text-center font-semibold">{qty}</span><button type="button" aria-label="One more" onClick={() => setQty((x) => Math.min(50, x + 1))} className="grid size-9 place-items-center rounded-full ring-1 ring-[#d5d5da]"><Plus className="size-4" /></button></span>
            <button type="button" onClick={() => onSave({ ...line, quantity: 0 })} className={BTN.red}><Trash className="size-4" />Remove</button>
            <button type="button" onClick={() => onSave({ ...line, optionIds: ids, quantity: qty, extra: [spice !== 'Normal' ? spice : '', note.trim()].filter(Boolean).join(', ') })} className={`${BTN.dark} ml-auto h-11`}>Save, {rs(price)}</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** Which table, how many guests. Seated tables can get more dishes too. */
function TablePicker({ tables, value, guests: g0, onClose, onPick }) {
  const [t, setT] = useState(value);
  const [g, setG] = useState(g0 || 2);
  return (
    <Modal onClose={onClose} label="Pick a table">
      <div className="rounded-[16px] bg-white p-5">
        <h2 className="font-display text-2xl text-[var(--color-base)]">Which table?</h2>
        <ul className="mt-4 grid max-h-[50dvh] grid-cols-6 gap-2 overflow-y-auto sm:grid-cols-8">{tables.map((x) => <li key={x.number}><button type="button" aria-pressed={t === x.number} onClick={() => setT(x.number)} title={x.sessionId ? 'Guests seated' : 'Free'} className={`grid aspect-square w-full place-items-center rounded-[8px] text-sm font-semibold ${t === x.number ? 'bg-gold text-ink ring-2 ring-[var(--color-base)]' : x.sessionId ? 'bg-[var(--color-base)] text-cream' : 'bg-[#f0f0f2] hover:bg-[#e6e6e9]'}`}>{x.number}</button></li>)}</ul>
        <p className="mt-2 flex gap-4 text-xs text-[#5f5f66]"><span className="flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-[var(--color-base)]" />Guests seated</span><span className="flex items-center gap-1.5"><span className="size-3 rounded-[3px] bg-[#f0f0f2]" />Free</span></p>
        <div className="mt-5 flex items-center gap-3"><span className="text-sm font-semibold">Guests</span><span className="flex items-center gap-1"><button type="button" aria-label="One less guest" onClick={() => setG((x) => Math.max(1, x - 1))} className="grid size-9 place-items-center rounded-full ring-1 ring-[#d5d5da]"><Minus className="size-4" /></button><span className="w-8 text-center font-semibold">{g}</span><button type="button" aria-label="One more guest" onClick={() => setG((x) => Math.min(40, x + 1))} className="grid size-9 place-items-center rounded-full ring-1 ring-[#d5d5da]"><Plus className="size-4" /></button></span>
          <button type="button" disabled={!t} onClick={() => onPick(t, g)} className={`${BTN.dark} ml-auto h-11`}>Use table {t ?? ''}</button></div>
      </div>
    </Modal>
  );
}
