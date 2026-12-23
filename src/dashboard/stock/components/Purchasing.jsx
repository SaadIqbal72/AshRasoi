'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AddressBook, CheckCircle, Lightning, Phone, Plus, ShoppingCart, Trash, Truck, WhatsappLogo, X } from '@phosphor-icons/react';
import { Select } from '@/dashboard/components/Select';
import { rs, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { barGhost, barRed, Switch } from '@/dashboard/ai/components/bits';
import { PAID_FROM } from '@/dashboard/finance/lib/options';
import { cancelPoAction, deleteSupplierAction, receivePoAction, savePoAction, saveSupplierAction } from '@/dashboard/stock/lib/actions';
import { PO_STATUS, qty, suggestQty, unitShort } from '@/dashboard/stock/lib/options';
import { btnLine, btnRed, btnSoft, card, chip, field, lbl } from '@/dashboard/stock/lib/styles';
import { ErrorNote, NumberBox, Sheet } from './kit';

const EV = { po: 'buy:new', sup: 'buy:supplier' };
export function PurchasingButtons() {
  return (
    <>
      <button type="button" onClick={() => window.dispatchEvent(new Event(EV.sup))} className={barGhost}><AddressBook className="size-4" aria-hidden /><span className="hidden md:inline">Add supplier</span></button>
      <button type="button" onClick={() => window.dispatchEvent(new Event(EV.po))} className={barRed}><Plus weight="bold" className="size-4" aria-hidden />New order</button>
    </>
  );
}

const day = (d) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00+05:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '');
const dayOf = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }) : '');
const pkToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
const waNumber = (p) => { const d = String(p ?? '').replace(/\D/g, ''); return d.startsWith('0') ? `92${d.slice(1)}` : d; };

/** The order as a WhatsApp message to the supplier. */
function waLink(po, restaurant) {
  const lines = po.lines.map((l) => `• ${l.name}: ${qty(l.qty, l.unit)}`).join('\n');
  const text = `Assalam o alaikum. Order PO-${po.no} from ${restaurant}:\n${lines}${po.expected ? `\nPlease deliver on ${day(po.expected)}.` : ''}${po.note ? `\n${po.note}` : ''}\nShukriya`;
  return `https://wa.me/${waNumber(po.phone)}?text=${encodeURIComponent(text)}`;
}

/** Suggested orders, the list of purchase orders, and suppliers. */
export function PurchasingBoard({ data, restaurant }) {
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState('open');
  const [po, setPo] = useState(null); // {} new, {draft lines}, or an order
  const [receive, setReceive] = useState(null);
  const [sup, setSup] = useState(null);
  useEffect(() => {
    const a = () => setPo({}), b = () => setSup({});
    window.addEventListener(EV.po, a); window.addEventListener(EV.sup, b);
    return () => { window.removeEventListener(EV.po, a); window.removeEventListener(EV.sup, b); };
  }, []);
  const stockById = useMemo(() => Object.fromEntries(data.stock.map((s) => [s.id, s])), [data.stock]);
  const low = data.stock.filter((s) => s.par > 0 && s.onHand <= s.par);
  const onOrder = new Set(data.orders.filter((o) => ['draft', 'ordered'].includes(o.status)).flatMap((o) => o.lines.map((l) => l.item)));
  const suggest = data.suppliers.map((s) => [s, low.filter((i) => i.supplierId === s.id && !onOrder.has(i.id))]).filter(([, l]) => l.length);
  const loose = low.filter((i) => !i.supplierId && !onOrder.has(i.id));
  const startFor = (s, items) => setPo({ supplierId: s?.id ?? '', lines: items.map((i) => ({ item: i.id, qty: suggestQty(i.onHand, i.par), cost: i.cost })) });
  useEffect(() => {
    if (params.get('reorder') && suggest.length) { startFor(suggest[0][0], suggest[0][1]); router.replace('/dashboard/purchasing', { scroll: false }); }
    else if (params.get('supplier') && data.suppliers.some((s) => s.id === params.get('supplier'))) {
      const s = data.suppliers.find((x) => x.id === params.get('supplier'));
      startFor(s, low.filter((i) => i.supplierId === s.id && !onOrder.has(i.id)));
      router.replace('/dashboard/purchasing', { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const list = data.orders.filter((o) => (tab === 'open' ? ['draft', 'ordered'].includes(o.status) : tab === 'received' ? o.status === 'received' : true));

  return (
    <div className="space-y-5">
      {suggest.length || loose.length ? (
        <section aria-labelledby="sug" className={`${card} p-4`}>
          <div className="flex items-center gap-2"><Lightning weight="fill" className="size-5 text-[#e0a106]" aria-hidden /><h2 id="sug" className="text-lg font-semibold">Running low, ready to order</h2></div>
          <p className="text-sm text-[#5f5f66]">We fill in enough to get each item back to twice its low level. Change anything before you send.</p>
          <ul className="mt-3 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {suggest.map(([s, items]) => (
              <li key={s.id} className="flex flex-col rounded-[12px] bg-[#fafafa] p-3.5 ring-1 ring-[#f0f0f2]">
                <p className="font-semibold">{s.name}</p>
                <p className="mt-1 text-sm text-[#5f5f66]">{items.map((i) => `${i.name} (${qty(suggestQty(i.onHand, i.par), i.unit)})`).join(', ')}</p>
                <p className="mt-1 text-xs text-[#8e8e95]">About {rs(items.reduce((t, i) => t + suggestQty(i.onHand, i.par) * i.cost, 0))}</p>
                <button type="button" onClick={() => startFor(s, items)} className={`${btnSoft} mt-3 self-start`}><ShoppingCart className="size-4" aria-hidden />Make the order</button>
              </li>
            ))}
            {loose.length ? (
              <li className="flex flex-col rounded-[12px] bg-[#fafafa] p-3.5 ring-1 ring-[#f0f0f2]">
                <p className="font-semibold">No supplier set</p>
                <p className="mt-1 text-sm text-[#5f5f66]">{loose.map((i) => i.name).join(', ')}</p>
                <button type="button" onClick={() => startFor(null, loose)} className={`${btnSoft} mt-3 self-start`}><ShoppingCart className="size-4" aria-hidden />Make the order</button>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      <div className="grid items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-labelledby="orders" className={`${card} min-w-0 p-3`}>
          <div className="flex flex-wrap items-center gap-2 p-1 pb-3">
            <h2 id="orders" className="mr-auto px-1 text-lg font-semibold">Purchase orders</h2>
            {[['open', 'Open'], ['received', 'Received'], ['all', 'All']].map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)} className={chip(tab === k)}>{l}</button>)}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]">{['Order', 'Supplier', 'Items', 'Delivery', 'Total', 'Status', ''].map((h, i, a) => <th key={h || i} className={`px-3 py-2.5 font-semibold ${i === 0 ? 'rounded-l-[8px]' : ''} ${i === a.length - 1 ? 'rounded-r-[8px]' : ''} ${h === 'Total' ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-[#f0f0f2]">
                {list.map((o) => {
                  const [label, tone] = PO_STATUS[o.status];
                  const late = o.status === 'ordered' && o.expected && o.expected < pkToday();
                  return (
                    <tr key={o.id} className="hover:bg-[#fafafa]">
                      <td className="px-3 py-3"><button type="button" onClick={() => setPo(o)} className="font-semibold hover:underline">PO-{o.no}</button><span className="block text-xs text-[#8e8e95]">{dayOf(o.createdAt)}</span></td>
                      <td className="px-3">{o.supplier}</td>
                      <td className="px-3 text-[#5f5f66]">{o.lines.length} {o.lines.length === 1 ? 'item' : 'items'}</td>
                      <td className={`px-3 ${late ? 'font-semibold text-[#b82118]' : 'text-[#5f5f66]'}`}>{o.status === 'received' ? `Came ${dayOf(o.receivedAt)}` : o.expected ? `${late ? 'Late, was ' : ''}${day(o.expected)}` : '—'}</td>
                      <td className="px-3 text-right font-semibold">{rs(o.total)}</td>
                      <td className="px-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{label}</span></td>
                      <td className="px-3 text-right">
                        {o.status === 'ordered' ? <button type="button" onClick={() => setReceive(o)} className={btnSoft}><Truck className="size-4" aria-hidden />Receive</button>
                          : o.status === 'draft' ? <button type="button" onClick={() => setPo(o)} className={btnSoft}>Finish</button> : null}
                      </td>
                    </tr>
                  );
                })}
                {!list.length ? <tr><td colSpan={7} className="px-3 py-10 text-center text-[#5f5f66]">{tab === 'open' ? 'No open orders.' : 'No orders yet.'} {data.suppliers.length ? 'Start one with New order.' : 'Add a supplier first.'}</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="sups" className={`${card} p-4`}>
          <div className="flex items-center justify-between gap-2"><h2 id="sups" className="text-lg font-semibold">Suppliers</h2><button type="button" onClick={() => setSup({})} className={btnSoft}><Plus className="size-4" aria-hidden />Add</button></div>
          <ul className="mt-2 divide-y divide-[#f0f0f2]">
            {data.suppliers.map((s) => (
              <li key={s.id} className="py-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fbf3e1] text-sm font-bold text-[#8a6a12]">{s.name.split(' ').slice(0, 2).map((x) => x[0]).join('').toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <button type="button" onClick={() => setSup(s)} className="block truncate text-left font-semibold hover:underline">{s.name}</button>
                    <span className="block text-xs text-[#5f5f66]">{[s.contact, `${s.items} item${s.items === 1 ? '' : 's'}`, s.open ? `${s.open} open` : null].filter(Boolean).join(' · ')}</span>
                    {s.spent ? <span className="block text-xs text-[#5f5f66]">{rs(s.spent)} this month</span> : null}
                  </span>
                  {s.phone ? <span className="flex gap-1">
                    <a href={`tel:${s.phone}`} aria-label={`Call ${s.name}`} className="grid size-8 place-items-center rounded-full text-[#5f5f66] hover:bg-[#f0f0f2]"><Phone className="size-4" /></a>
                    <a href={`https://wa.me/${waNumber(s.phone)}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${s.name}`} className="grid size-8 place-items-center rounded-full text-[#1c7549] hover:bg-[#e3f4eb]"><WhatsappLogo weight="fill" className="size-4" /></a>
                  </span> : null}
                </div>
                {s.note ? <p className="ml-[52px] mt-1 text-xs text-[#8e8e95]">{s.note}</p> : null}
              </li>
            ))}
            {!data.suppliers.length ? <li className="py-6 text-center text-sm text-[#8e8e95]">No suppliers yet. Add the people you buy from.</li> : null}
          </ul>
        </section>
      </div>
      {po ? <PoSheet po={po.id ? po : null} start={po.id ? null : po} data={data} stockById={stockById} restaurant={restaurant} onClose={() => setPo(null)} onReceive={(o) => { setPo(null); setReceive(o); }} /> : null}
      {receive ? <ReceiveSheet po={receive} onClose={() => setReceive(null)} /> : null}
      {sup ? <SupplierSheet supplier={sup.id ? sup : null} onClose={() => setSup(null)} /> : null}
    </div>
  );
}

function PoSheet({ po, start, data, stockById, restaurant, onClose, onReceive }) {
  const { act, toast } = useAct();
  const locked = po && !['draft', 'ordered'].includes(po.status);
  const [supplierId, setSupplierId] = useState(po?.supplierId ?? start?.supplierId ?? data.suppliers[0]?.id ?? '');
  const [expected, setExpected] = useState(po?.expected ?? '');
  const [note, setNote] = useState(po?.note ?? '');
  const [lines, setLines] = useState(() => (po?.lines ?? start?.lines ?? []).map((l, i) => ({ key: `${l.item}-${i}`, item: l.item, qty: String(l.received ?? l.qty), cost: String(l.cost) })));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState('');
  const used = new Set(lines.map((l) => l.item));
  const total = lines.reduce((t, l) => t + (Number(l.qty) || 0) * (Number(l.cost) || 0), 0);
  const supplier = data.suppliers.find((s) => s.id === supplierId);
  const theirs = data.stock.filter((s) => s.supplierId === supplierId && !used.has(s.id));
  const set = (i, patch) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const addLine = (id) => { const s = stockById[id]; if (s) setLines((ls) => [...ls, { key: Math.random().toString(36).slice(2), item: id, qty: String(suggestQty(s.onHand, s.par) || 1), cost: String(s.cost) }]); };
  const save = async (send) => {
    setErr('');
    if (!supplierId) return setErr('Pick a supplier');
    if (!lines.length) return setErr('Add at least one item');
    setBusy(send ? 'send' : 'save');
    const r = await act('po', () => savePoAction(po?.id ?? null, { supplierId, expected, note, lines }, send), send ? 'Order marked as sent' : 'Draft saved');
    setBusy('');
    if (!r?.ok) return setErr(r?.error ?? 'Something went wrong');
    if (send && supplier?.phone) window.open(waLink(r.data, restaurant), '_blank', 'noopener');
    onClose();
  };
  const cancel = async () => {
    if (!window.confirm(po.status === 'draft' ? `Throw away draft PO-${po.no}?` : `Cancel PO-${po.no}? Tell ${po.supplier} too.`)) return;
    const r = await act('cancel', () => cancelPoAction(po.id), po.status === 'draft' ? 'Draft thrown away' : 'Order cancelled');
    if (r?.ok) onClose(); else setErr(r?.error ?? '');
  };
  if (!data.suppliers.length && !po) {
    return (
      <Sheet title="New purchase order" icon={ShoppingCart} onClose={onClose} footer={<button type="button" onClick={onClose} className={btnLine}>Close</button>}>
        <p className="text-sm text-[#5f5f66]">Add the supplier you buy from first, with Add supplier at the top of the screen.</p>
      </Sheet>
    );
  }
  return (
    <Sheet wide title={po ? `PO-${po.no}` : 'New purchase order'} sub={po ? `${PO_STATUS[po.status][0]} · ${po.supplier}${po.status === 'received' ? `, came ${dayOf(po.receivedAt)}` : ''}` : 'What to buy and from whom'} icon={ShoppingCart} onClose={onClose}
      footer={locked ? <button type="button" onClick={onClose} className={btnLine}>Close</button> : <>
        {po ? <button type="button" onClick={cancel} className="mr-auto inline-flex h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-[#b82118] hover:bg-[#fdecea]"><X className="size-4" aria-hidden />{po.status === 'draft' ? 'Throw away' : 'Cancel order'}</button> : null}
        {po?.status === 'ordered' ? <>
          {po.phone ? <a href={waLink(po, restaurant)} target="_blank" rel="noopener noreferrer" className={btnLine}><WhatsappLogo weight="fill" className="size-4 text-[#1c7549]" aria-hidden />Send again</a> : null}
          <button type="button" disabled={!!busy} onClick={() => save(false)} className={btnLine}>{busy === 'save' ? 'Saving…' : 'Save changes'}</button>
          <button type="button" onClick={() => onReceive(po)} className={btnRed}><Truck className="size-4" aria-hidden />Receive delivery</button>
        </> : <>
          <button type="button" disabled={!!busy} onClick={() => save(false)} className={btnLine}>{busy === 'save' ? 'Saving…' : 'Save draft'}</button>
          <button type="button" disabled={!!busy} onClick={() => save(true)} className={btnRed}>{supplier?.phone ? <WhatsappLogo weight="fill" className="size-4" aria-hidden /> : <CheckCircle className="size-4" aria-hidden />}{busy === 'send' ? 'Saving…' : supplier?.phone ? 'Send on WhatsApp' : 'Mark as sent'}</button>
        </>}
      </>}>
      <fieldset disabled={locked} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={lbl}>Supplier</span>
            <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className={field} disabled={locked}>{!supplierId ? <option value="">Pick one</option> : null}{data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
          </label>
          <label className="block"><span className={lbl}>Deliver on</span><input type="date" min={pkToday()} value={expected ?? ''} onChange={(e) => setExpected(e.target.value)} className={field} /></label>
        </div>
        <div>
          <div className="hidden grid-cols-[minmax(0,1fr)_140px_150px_110px_36px] gap-2 px-1 pb-2 text-xs font-medium text-[#5f5f66] sm:grid"><span>Item</span><span>Amount</span><span>Price each</span><span className="text-right">Total</span><span /></div>
          <ul className="space-y-2">
            {lines.map((l, i) => {
              const s = stockById[l.item];
              return (
                <li key={l.key} className="grid grid-cols-2 items-center gap-2 rounded-[10px] bg-[#fafafa] p-2 sm:grid-cols-[minmax(0,1fr)_140px_150px_110px_36px] sm:bg-transparent sm:p-0">
                  <span className="col-span-2 min-w-0 sm:col-span-1">
                    <span className="block truncate font-medium">{s?.name ?? po?.lines.find((x) => x.item === l.item)?.name}</span>
                    {s ? <span className="block text-xs text-[#8e8e95]">{qty(Math.max(0, s.onHand), s.unit)} on the shelf{s.par ? `, low at ${qty(s.par, s.unit)}` : ''}</span> : null}
                  </span>
                  <NumberBox value={l.qty} onChange={(x) => set(i, { qty: x })} unit={s ? unitShort(s.unit) : ''} label="Amount" className="h-10" />
                  <NumberBox value={l.cost} onChange={(x) => set(i, { cost: x })} before="Rs" label="Price each" className="h-10" />
                  <span className="text-right font-semibold">{rs((Number(l.qty) || 0) * (Number(l.cost) || 0))}</span>
                  {!locked ? <button type="button" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label={`Remove ${s?.name ?? 'line'}`} className="grid size-9 place-items-center justify-self-end rounded-full text-[#5f5f66] hover:bg-[#fdecea] hover:text-[#b82118]"><Trash className="size-4" /></button> : <span />}
                </li>
              );
            })}
          </ul>
          {!lines.length ? <p className="rounded-[10px] bg-[#fafafa] px-4 py-5 text-center text-sm text-[#5f5f66]">No items yet.</p> : null}
          {!locked ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="po-add">Add an item</label>
              <Select id="po-add" value="" onChange={(e) => addLine(e.target.value)} className="h-10 min-w-56 rounded-[10px] bg-white px-3 text-sm ring-1 ring-[#d5d5da]">
                <option value="">Add an item…</option>
                {theirs.length ? <optgroup label={`From ${supplier?.name ?? 'this supplier'}`}>{theirs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup> : null}
                <optgroup label="Everything else">{data.stock.filter((s) => s.supplierId !== supplierId && !used.has(s.id)).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</optgroup>
              </Select>
              {theirs.length ? <button type="button" onClick={() => theirs.forEach((s) => addLine(s.id))} className={btnSoft}>Add all {theirs.length} from {supplier?.name}</button> : null}
            </div>
          ) : null}
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-end">
          <label className="block"><span className={lbl}>Note for the supplier <span className="font-normal text-[#8e8e95]">(optional)</span></span><input maxLength={300} value={note ?? ''} onChange={(e) => setNote(e.target.value)} placeholder="Please bring before 10 am" className={field} /></label>
          <div className="rounded-[12px] bg-[var(--color-base)] px-4 py-3 text-cream"><span className="block text-xs text-blush">Order total</span><span className="font-display text-2xl">{rs(total)}</span></div>
        </div>
        <ErrorNote>{err}</ErrorNote>
      </fieldset>
      {toast}
    </Sheet>
  );
}

/** The delivery came: check amounts and prices, then it goes on the shelf (and into Expenses, if you like). */
function ReceiveSheet({ po, onClose }) {
  const { act, toast } = useAct();
  const [lines, setLines] = useState(() => po.lines.map((l) => ({ id: l.id, name: l.name, unit: l.unit, ordered: l.qty, qty: String(l.qty), cost: String(l.cost) })));
  const [expense, setExpense] = useState(true);
  const [paidFrom, setPaidFrom] = useState('cash');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const total = lines.reduce((t, l) => t + (Number(l.qty) || 0) * (Number(l.cost) || 0), 0);
  const short = lines.filter((l) => Number(l.qty) < l.ordered).length;
  const set = (i, patch) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const save = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    const r = await act('recv', () => receivePoAction(po.id, lines.map((l) => ({ id: l.id, qty: l.qty || 0, cost: l.cost || 0 })), expense ? paidFrom : null), `PO-${po.no} is on the shelf`);
    setSaving(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };
  return (
    <Sheet wide title={`Receive PO-${po.no}`} sub={`From ${po.supplier}. Change anything that came different.`} icon={Truck} onClose={onClose} onSubmit={save}
      footer={<><span className="mr-auto text-sm text-[#5f5f66]">{short ? `${short} item${short === 1 ? '' : 's'} came short` : 'Everything came'}</span><button type="button" onClick={onClose} className={btnLine}>Cancel</button><button type="submit" disabled={saving} className={btnRed}><CheckCircle className="size-4" aria-hidden />{saving ? 'Saving…' : `Receive ${rs(total)}`}</button></>}>
      <div className="space-y-5">
        <ul className="divide-y divide-[#f0f0f2]">
          {lines.map((l, i) => (
            <li key={l.id} className="grid grid-cols-2 items-center gap-2 py-2.5 sm:grid-cols-[minmax(0,1fr)_150px_150px_110px]">
              <span className="col-span-2 min-w-0 sm:col-span-1"><span className="block truncate font-medium">{l.name}</span><span className="block text-xs text-[#8e8e95]">Ordered {qty(l.ordered, l.unit)}</span></span>
              <NumberBox value={l.qty} onChange={(x) => set(i, { qty: x })} unit={unitShort(l.unit)} label={`${l.name} that came`} className={`h-10 ${Number(l.qty) < l.ordered ? 'ring-[#e0a106]' : ''}`} />
              <NumberBox value={l.cost} onChange={(x) => set(i, { cost: x })} before="Rs" label={`Price each for ${l.name}`} className="h-10" />
              <span className="text-right font-semibold">{rs((Number(l.qty) || 0) * (Number(l.cost) || 0))}</span>
            </li>
          ))}
        </ul>
        <div className="rounded-[12px] bg-[#f5f5f6] p-4">
          <div className="flex items-center justify-between gap-4">
            <span><span className="block text-sm font-medium">Add to Expenses</span><span className="block text-xs text-[#5f5f66]">As Food, dated today, so Profit and loss counts it</span></span>
            <Switch on={expense} onChange={setExpense} label="Add to Expenses" />
          </div>
          {expense ? <label className="mt-3 block"><span className={lbl}>Paid from</span><Select value={paidFrom} onChange={(e) => setPaidFrom(e.target.value)} className={field}>{PAID_FROM.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></label> : null}
        </div>
        <p className="text-xs text-[#5f5f66]">New prices become each item’s cost, and recipes that use them are costed again.</p>
        <ErrorNote>{err}</ErrorNote>
      </div>
      {toast}
    </Sheet>
  );
}

export function SupplierSheet({ supplier, onClose }) {
  const { act, toast } = useAct();
  const [v, setV] = useState(() => ({ name: supplier?.name ?? '', contact: supplier?.contact ?? '', phone: supplier?.phone ?? '', note: supplier?.note ?? '' }));
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    const r = await act('sup', () => saveSupplierAction(supplier?.id ?? null, v), supplier ? 'Supplier saved' : 'Supplier added');
    setSaving(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };
  const remove = async () => {
    if (!window.confirm(`Remove ${supplier.name}? Their past orders stay.`)) return;
    const r = await act('del', () => deleteSupplierAction(supplier.id), 'Supplier removed');
    if (r?.ok) onClose(); else setErr(r?.error ?? '');
  };
  return (
    <Sheet title={supplier ? `Change ${supplier.name}` : 'Add a supplier'} sub="Someone you buy stock from" icon={AddressBook} onClose={onClose} onSubmit={save}
      footer={<>
        {supplier ? <button type="button" onClick={remove} className="mr-auto inline-flex h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-[#b82118] hover:bg-[#fdecea]"><Trash className="size-4" aria-hidden />Remove</button> : null}
        <button type="button" onClick={onClose} className={btnLine}>Cancel</button>
        <button type="submit" disabled={saving} className={btnRed}>{saving ? 'Saving…' : supplier ? 'Save supplier' : 'Add supplier'}</button>
      </>}>
      <div className="space-y-4">
        <label className="block"><span className={lbl}>Business name</span><input required minLength={2} maxLength={80} value={v.name} onChange={set('name')} placeholder="Lahore Meat Co" className={field} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={lbl}>Person to talk to</span><input maxLength={80} value={v.contact} onChange={set('contact')} placeholder="Asif Butt" className={field} /></label>
          <label className="block"><span className={lbl}>Phone or WhatsApp</span><input type="tel" inputMode="tel" maxLength={30} value={v.phone} onChange={set('phone')} placeholder="0300 1234567" className={field} /></label>
        </div>
        <label className="block"><span className={lbl}>Note <span className="font-normal text-[#8e8e95]">(optional)</span></span><input maxLength={300} value={v.note} onChange={set('note')} placeholder="Delivers before 10 am, closed Fridays" className={field} /></label>
        <ErrorNote>{err}</ErrorNote>
      </div>
      {toast}
    </Sheet>
  );
}
