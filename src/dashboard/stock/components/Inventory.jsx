'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ClipboardText, Package, PencilSimple, Plus, Scales, ShoppingCart, Trash, Truck, Warning } from '@phosphor-icons/react';
import { Select } from '@/dashboard/components/Select';
import { rs, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { barGhost, barRed } from '@/dashboard/ai/components/bits';
import { countStockAction, deleteStockItemAction, saveStockItemAction, wasteAction } from '@/dashboard/stock/lib/actions';
import { STOCK_GROUPS, UNITS, WASTE_REASONS, groupName, qty, stockState, unitShort, wasteName } from '@/dashboard/stock/lib/options';
import { btnLine, btnRed, card, chip, field, hint, lbl } from '@/dashboard/stock/lib/styles';
import { ErrorNote, NumberBox, SearchBox, Sheet } from './kit';

const EV = { add: 'stock:add', count: 'stock:count', waste: 'stock:waste' };
export function InventoryButtons() {
  const fire = (k) => () => window.dispatchEvent(new Event(EV[k]));
  return (
    <>
      <button type="button" onClick={fire('waste')} className={barGhost}><Trash className="size-4" aria-hidden /><span className="hidden md:inline">Log waste</span></button>
      <button type="button" onClick={fire('count')} className={barGhost}><ClipboardText className="size-4" aria-hidden /><span className="hidden md:inline">Count stock</span></button>
      <button type="button" onClick={fire('add')} className={barRed}><Plus weight="bold" className="size-4" aria-hidden />Add item</button>
    </>
  );
}

const when = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Karachi' }) : '');

/** The stock list with levels, plus the count, waste and item popups. */
export function StockBoard({ data, canBuy }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('all');
  const [state, setState] = useState('all');
  const [form, setForm] = useState(null);
  const [counting, setCounting] = useState(false);
  const [waste, setWaste] = useState(null);
  useEffect(() => {
    const a = () => setForm({}), c = () => setCounting(true), w = () => setWaste({});
    window.addEventListener(EV.add, a); window.addEventListener(EV.count, c); window.addEventListener(EV.waste, w);
    return () => { window.removeEventListener(EV.add, a); window.removeEventListener(EV.count, c); window.removeEventListener(EV.waste, w); };
  }, []);
  const s = q.trim().toLowerCase();
  const items = data.items.map((i) => ({ ...i, st: stockState(i.onHand, i.par) }));
  const list = items.filter((i) => (group === 'all' || i.category === group) && (state === 'all' || (state === 'low' ? i.st[0] !== 'ok' : i.st[0] === state)) && (!s || i.name.toLowerCase().includes(s)));
  const low = items.filter((i) => i.st[0] !== 'ok').sort((a, b) => a.onHand / (a.par || 1) - b.onHand / (b.par || 1));
  const groups = STOCK_GROUPS.filter(([k]) => items.some((i) => i.category === k));
  const cost = data.canCost;

  if (!data.items.length) {
    return (
      <>
        <div className={`${card} max-w-2xl p-7`}>
          <Package weight="fill" className="size-9 text-[var(--color-base)]" aria-hidden />
          <h2 className="mt-3 font-display text-2xl text-[var(--color-base)]">Start your stock list</h2>
          <p className="mt-2 text-sm text-[#5f5f66]">Add what you buy and cook with: chicken, rice, oil, onions, boxes. For each one, say how much is on the shelf now and when it counts as low.</p>
          <ol className="mt-4 space-y-2 text-sm">
            {['Add your stock items here', 'Give each dish a recipe on the Recipes screen', 'Every order then takes what it uses off the shelf. Count once a week to keep it right.'].map((t, i) => (
              <li key={t} className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#fdecea] text-xs font-bold text-[#b82118]">{i + 1}</span>{t}</li>
            ))}
          </ol>
          <button type="button" onClick={() => setForm({})} className={`${btnRed} mt-5`}><Plus weight="bold" className="size-4" aria-hidden />Add the first item</button>
        </div>
        {form ? <ItemForm item={null} data={data} canBuy={canBuy} onClose={() => setForm(null)} /> : null}
      </>
    );
  }

  return (
    <div className="space-y-5">
      {low.length ? (
        <section aria-label="Running low" className="flex flex-wrap items-center gap-3 rounded-[12px] bg-[#fff6e5] px-4 py-3 ring-1 ring-[#f6dca6]">
          <Warning weight="fill" className="size-5 shrink-0 text-[#c27c00]" aria-hidden />
          <p className="min-w-0 flex-1 text-sm text-[#5c4508]">
            <span className="font-semibold">{low.length} {low.length === 1 ? 'item is' : 'items are'} running low: </span>
            {low.slice(0, 5).map((i, n) => <span key={i.id}>{n ? ', ' : ''}{i.name}{i.st[0] === 'out' ? ' (out)' : ''}</span>)}{low.length > 5 ? ` and ${low.length - 5} more` : ''}
          </p>
          {canBuy ? <Link href="/dashboard/purchasing?reorder=1" className="inline-flex h-9 items-center gap-2 rounded-[8px] bg-[var(--color-base)] px-3.5 text-sm font-semibold text-cream hover:bg-[#6b1018]"><ShoppingCart className="size-4" aria-hidden />Order now</Link> : null}
        </section>
      ) : null}

      <div className="grid items-start gap-5 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label="Stock" className={`${card} min-w-0 p-3`}>
          <div className="flex flex-wrap items-center gap-2 p-1 pb-3">
            <SearchBox value={q} onChange={setQ} placeholder="Find an item" />
            <label className="sr-only" htmlFor="st-group">Group</label>
            <Select id="st-group" value={group} onChange={(e) => setGroup(e.target.value)} className="h-10 rounded-[10px] bg-white px-2 text-sm ring-1 ring-[#e6e6e9]">
              <option value="all">All groups</option>{groups.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </Select>
            <div className="flex gap-1.5" role="group" aria-label="Show">
              {[['all', 'All'], ['low', 'Low or out'], ['out', 'Out']].map(([k, l]) => <button key={k} type="button" aria-pressed={state === k} onClick={() => setState(k)} className={chip(state === k)}>{l}</button>)}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]">
                {['Item', 'On the shelf', 'Status', 'Used, 7 days', ...(cost ? ['Cost', 'Value'] : []), 'Supplier', ''].map((h, i, a) => <th key={h || i} className={`px-3 py-2.5 font-semibold ${i === 0 ? 'rounded-l-[8px]' : ''} ${i === a.length - 1 ? 'rounded-r-[8px]' : ''} ${['Used, 7 days', 'Cost', 'Value'].includes(h) ? 'text-right' : ''}`}>{h}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-[#f0f0f2]">
                {list.map((i) => {
                  const fill = i.par > 0 ? Math.min(1, Math.max(0, i.onHand) / (i.par * 2)) : 1;
                  return (
                    <tr key={i.id} className="hover:bg-[#fafafa]">
                      <td className="px-3 py-2.5"><button type="button" onClick={() => setForm(i)} className="text-left font-semibold hover:underline">{i.name}</button><span className="block text-xs text-[#8e8e95]">{groupName(i.category)}{i.dishes ? ` · in ${i.dishes} dish${i.dishes === 1 ? '' : 'es'}` : ''}</span></td>
                      <td className="px-3">
                        <span className="font-semibold">{qty(Math.max(0, i.onHand), i.unit)}</span>
                        <span className="mt-1 block h-1.5 w-28 overflow-hidden rounded-full bg-[#f0f0f2]" aria-hidden><span className={`chart-x block h-full rounded-full ${i.st[0] === 'ok' ? 'bg-[#1c7549]' : i.st[0] === 'low' ? 'bg-[#e0a106]' : 'bg-[#d92b20]'}`} style={{ width: `${Math.max(4, fill * 100)}%` }} /></span>
                        {i.par ? <span className="mt-0.5 block text-[11px] text-[#8e8e95]">Low at {qty(i.par, i.unit)}</span> : null}
                      </td>
                      <td className="px-3"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${i.st[2]}`}>{i.st[1]}</span></td>
                      <td className="px-3 text-right">{i.usedWeek ? qty(i.usedWeek, i.unit) : '—'}</td>
                      {cost ? <><td className="px-3 text-right text-[#5f5f66]">{rs(i.cost)}<span className="text-xs"> / {unitShort(i.unit)}</span></td><td className="px-3 text-right font-semibold">{rs(Math.max(0, i.onHand) * i.cost)}</td></> : null}
                      <td className="px-3 text-[#5f5f66]">{i.supplier ?? <span className="text-[#8e8e95]">—</span>}</td>
                      <td className="px-3"><span className="flex justify-end gap-1">
                        <button type="button" onClick={() => setWaste({ item: i.id })} title="Log waste" aria-label={`Log waste of ${i.name}`} className="grid size-8 place-items-center rounded-full text-[#5f5f66] hover:bg-[#fdecea] hover:text-[#b82118]"><Trash className="size-4" /></button>
                        <button type="button" onClick={() => setForm(i)} title="Change" aria-label={`Change ${i.name}`} className="grid size-8 place-items-center rounded-full text-[#5f5f66] hover:bg-[#f0f0f2]"><PencilSimple className="size-4" /></button>
                      </span></td>
                    </tr>
                  );
                })}
                {!list.length ? <tr><td colSpan={8} className="px-3 py-10 text-center text-[#5f5f66]">No items match.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="moves" className={`${card} p-4`}>
          <h2 id="moves" className="text-lg font-semibold">Latest changes</h2>
          <p className="text-xs text-[#5f5f66]">Deliveries, counts and waste. Sales come off the shelf on their own.</p>
          <ul className="mt-3 max-h-[640px] divide-y divide-[#f0f0f2] overflow-y-auto pr-1 [scrollbar-width:thin]">
            {data.moves.map((m) => {
              const [I, tone, title] = m.kind === 'received' ? [Truck, 'bg-[#e3f4eb] text-[#1c7549]', `${qty(m.qty, m.unit)} came in`]
                : m.kind === 'waste' ? [Trash, 'bg-[#fdecea] text-[#b82118]', `${qty(-m.qty, m.unit)} thrown away, ${wasteName(m.reason).toLowerCase()}`]
                : m.kind === 'count' ? [Scales, 'bg-[#f0f0f2] text-[#3a3a3e]', m.expected != null && Math.abs(m.qty - m.expected) > 0.0005 ? `Counted ${qty(m.qty, m.unit)}, expected ${qty(m.expected, m.unit)}` : `Counted ${qty(m.qty, m.unit)}`]
                : [ArrowDown, 'bg-[#f0f0f2] text-[#3a3a3e]', `Changed by ${qty(m.qty, m.unit)}`];
              return (
                <li key={m.id} className="flex gap-3 py-2.5">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full ${tone}`}><I className="size-4" aria-hidden /></span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block font-semibold">{m.item}</span>
                    <span className="block text-[#3a3a3e]">{title}</span>
                    <span className="block text-xs text-[#8e8e95]">{when(m.at)}{m.who ? ` · ${m.who}` : ''}{m.note ? ` · ${m.note}` : ''}</span>
                  </span>
                  {cost && m.value ? <span className={`shrink-0 text-sm font-semibold ${m.value < 0 ? 'text-[#b82118]' : 'text-[#1c7549]'}`}>{m.value < 0 ? '−' : '+'}{rs(Math.abs(m.value))}</span> : null}
                </li>
              );
            })}
            {!data.moves.length ? <li className="py-8 text-center text-sm text-[#8e8e95]">Nothing yet.</li> : null}
          </ul>
        </section>
      </div>
      {form ? <ItemForm item={form.id ? form : null} data={data} canBuy={canBuy} onClose={() => setForm(null)} /> : null}
      {counting ? <CountSheet items={items} onClose={() => setCounting(false)} /> : null}
      {waste ? <WasteSheet items={items} start={waste.item} canCost={cost} onClose={() => setWaste(null)} /> : null}
    </div>
  );
}

function ItemForm({ item, data, canBuy, onClose }) {
  const { act, toast } = useAct();
  const [v, setV] = useState(() => ({ name: item?.name ?? '', unit: item?.unit ?? 'kg', category: item?.category ?? 'meat', cost: item?.cost != null ? String(item.cost) : '', par: item ? String(item.par) : '', supplierId: item?.supplierId ?? '', start: '' }));
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  const save = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    const r = await act('save', () => saveStockItemAction(item?.id ?? null, v), item ? 'Item saved' : 'Item added');
    setSaving(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };
  const remove = async () => {
    if (!window.confirm(`Remove ${item.name} from the stock list? It also leaves every recipe.`)) return;
    const r = await act('del', () => deleteStockItemAction(item.id), 'Item removed');
    if (r?.ok) onClose(); else setErr(r?.error ?? '');
  };
  return (
    <Sheet title={item ? `Change ${item.name}` : 'Add a stock item'} sub={item ? `${qty(Math.max(0, item.onHand), item.unit)} on the shelf now` : 'Something you buy and cook with'} icon={Package} onClose={onClose} onSubmit={save}
      footer={<>
        {item && canBuy ? <button type="button" onClick={remove} className="mr-auto inline-flex h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-[#b82118] hover:bg-[#fdecea]"><Trash className="size-4" aria-hidden />Remove</button> : null}
        <button type="button" onClick={onClose} className={btnLine}>Cancel</button>
        <button type="submit" disabled={saving} className={btnRed}>{saving ? 'Saving…' : item ? 'Save item' : 'Add item'}</button>
      </>}>
      <div className="space-y-4">
        <label className="block"><span className={lbl}>Name</span><input required minLength={2} maxLength={60} value={v.name} onChange={set('name')} placeholder="Chicken, whole" className={field} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={lbl}>Counted in</span><Select value={v.unit} onChange={set('unit')} className={field}>{UNITS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></label>
          <label className="block"><span className={lbl}>Group</span><Select value={v.category} onChange={set('category')} className={field}>{STOCK_GROUPS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></label>
          {data.canCost ? <label className="block"><span className={lbl}>Price you pay</span><NumberBox before="Rs" unit={`per ${unitShort(v.unit)}`} value={v.cost} onChange={set('cost')} label="Price per unit" placeholder="640" /><span className={hint}>Updates when a delivery comes in</span></label> : null}
          <label className="block"><span className={lbl}>Low when under</span><NumberBox unit={unitShort(v.unit)} value={v.par} onChange={set('par')} label="Low stock level" placeholder="5" /><span className={hint}>We warn you and suggest an order</span></label>
          {!item ? <label className="block"><span className={lbl}>On the shelf now</span><NumberBox unit={unitShort(v.unit)} value={v.start} onChange={set('start')} label="Amount on the shelf now" placeholder="0" /></label> : null}
          <label className="block"><span className={lbl}>Usual supplier</span>
            <Select value={v.supplierId} onChange={set('supplierId')} className={field}><option value="">None</option>{data.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
            {!data.suppliers.length && canBuy ? <span className={hint}>Add suppliers on the <Link href="/dashboard/purchasing" className="font-semibold text-[#b82118] hover:underline">Purchasing</Link> screen</span> : null}
          </label>
        </div>
        <ErrorNote>{err}</ErrorNote>
      </div>
      {toast}
    </Sheet>
  );
}

/** Walk the shelves and type what is there. Blank lines are skipped. */
function CountSheet({ items, onClose }) {
  const { act, toast } = useAct();
  const [v, setV] = useState({});
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const s = q.trim().toLowerCase();
  const byGroup = useMemo(() => STOCK_GROUPS.map(([k, l]) => [l, items.filter((i) => i.category === k && (!s || i.name.toLowerCase().includes(s)))]).filter(([, l]) => l.length), [items, s]);
  const typed = Object.entries(v).filter(([, x]) => x !== '');
  const off = typed.filter(([id, x]) => { const i = items.find((y) => y.id === id); return i && Math.abs(Number(x) - Math.max(0, i.onHand)) > 0.0005; }).length;
  const save = async (e) => {
    e.preventDefault(); setErr('');
    if (!typed.length) return setErr('Type at least one amount');
    setSaving(true);
    const r = await act('count', () => countStockAction(typed.map(([item, x]) => ({ item, qty: x }))), `Count saved for ${typed.length} item${typed.length === 1 ? '' : 's'}`);
    setSaving(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };
  return (
    <Sheet wide title="Count stock" sub="Type what is on the shelf. Leave a line blank to skip it." icon={ClipboardText} onClose={onClose} onSubmit={save}
      footer={<>
        <span className="mr-auto text-sm text-[#5f5f66]">{typed.length} counted{off ? `, ${off} different from expected` : ''}</span>
        <button type="button" onClick={onClose} className={btnLine}>Cancel</button>
        <button type="submit" disabled={saving || !typed.length} className={btnRed}>{saving ? 'Saving…' : 'Save count'}</button>
      </>}>
      <div className="mb-4 flex"><SearchBox value={q} onChange={setQ} placeholder="Find an item" /></div>
      <div className="space-y-5">
        {byGroup.map(([g, list]) => (
          <section key={g} aria-label={g}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8e8e95]">{g}</h3>
            <ul className="divide-y divide-[#f0f0f2]">
              {list.map((i) => {
                const x = v[i.id] ?? '', diff = x === '' ? null : Number(x) - Math.max(0, i.onHand);
                return (
                  <li key={i.id} className="grid grid-cols-[minmax(0,1fr)_150px] items-center gap-3 py-2 sm:grid-cols-[minmax(0,1fr)_120px_150px_110px]">
                    <span className="min-w-0 truncate font-medium">{i.name}</span>
                    <span className="hidden text-sm text-[#5f5f66] sm:block">Expected {qty(Math.max(0, i.onHand), i.unit)}</span>
                    <NumberBox value={x} onChange={(y) => setV((o) => ({ ...o, [i.id]: y }))} unit={unitShort(i.unit)} label={`${i.name} on the shelf`} className="h-10" />
                    <span className={`hidden text-right text-sm font-semibold sm:block ${diff == null || Math.abs(diff) < 0.0005 ? 'text-[#8e8e95]' : diff < 0 ? 'text-[#b82118]' : 'text-[#1c7549]'}`}>
                      {diff == null ? '' : Math.abs(diff) < 0.0005 ? 'Matches' : `${diff > 0 ? '+' : '−'}${qty(Math.abs(diff), i.unit)}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-4"><ErrorNote>{err}</ErrorNote></div>
      {toast}
    </Sheet>
  );
}

function WasteSheet({ items, start, canCost, onClose }) {
  const { act, toast } = useAct();
  const [item, setItem] = useState(start ?? '');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('spoiled');
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const it = items.find((i) => i.id === item);
  const save = async (e) => {
    e.preventDefault(); setErr('');
    if (!it) return setErr('Pick an item');
    if (!(Number(amount) > 0)) return setErr('Type how much was thrown away');
    setSaving(true);
    const r = await act('waste', () => wasteAction(item, amount, reason, note), `Waste of ${it.name} logged`);
    setSaving(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };
  return (
    <Sheet title="Log waste" sub="Food thrown away comes off the shelf and shows in the Inventory report" icon={Trash} onClose={onClose} onSubmit={save}
      footer={<><button type="button" onClick={onClose} className={btnLine}>Cancel</button><button type="submit" disabled={saving} className={btnRed}>{saving ? 'Saving…' : 'Log waste'}</button></>}>
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
          <label className="block"><span className={lbl}>Item</span>
            <Select required value={item} onChange={(e) => setItem(e.target.value)} className={field}>{!item ? <option value="">Pick an item</option> : null}{items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</Select>
          </label>
          <label className="block"><span className={lbl}>How much</span><NumberBox required value={amount} onChange={setAmount} unit={it ? unitShort(it.unit) : ''} label="Amount thrown away" placeholder="1.5" /></label>
        </div>
        {it && canCost && Number(amount) > 0 ? <p className="text-sm text-[#5f5f66]">That is about <span className="font-semibold text-[#b82118]">{rs(Number(amount) * it.cost)}</span> of food.</p> : null}
        <fieldset>
          <legend className={lbl}>Why</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {WASTE_REASONS.map(([k, l]) => (
              <label key={k} className={`flex cursor-pointer items-center gap-2.5 rounded-[10px] px-3.5 py-3 text-sm ring-1 transition-colors ${reason === k ? 'bg-[#fdecea] font-semibold text-[#b82118] ring-[#d92b20]' : 'ring-[#e6e6e9] hover:bg-[#f5f5f6]'}`}>
                <input type="radio" name="reason" value={k} checked={reason === k} onChange={() => setReason(k)} className="size-4 accent-[#d92b20]" />{l}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block"><span className={lbl}>Note <span className="font-normal text-[#8e8e95]">(optional)</span></span><input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Fridge 2 was warm overnight" className={field} /></label>
        <ErrorNote>{err}</ErrorNote>
      </div>
      {toast}
    </Sheet>
  );
}
