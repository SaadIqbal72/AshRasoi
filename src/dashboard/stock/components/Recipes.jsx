'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, ListChecks, Package, Plus, Trash, Warning } from '@/global/components/icons';
import { Select } from '@/dashboard/components/Select';
import { Dish, rs, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { saveRecipeAction } from '@/dashboard/stock/lib/actions';
import { costTone, fromSmall, smallUnit, toSmall } from '@/dashboard/stock/lib/options';
import { btnLine, btnRed, btnSoft, card, chip, field } from '@/dashboard/stock/lib/styles';
import { ErrorNote, NumberBox, SearchBox } from './kit';

const pct = (cost, price) => (cost != null && price > 0 ? (cost / price) * 100 : null);
const round = (n) => Math.round(n * 1000) / 1000;

/** Pick a dish on the left, say what goes into one plate on the right. The dish cost follows the stock prices. */
export function RecipeBook({ data }) {
  const params = useSearchParams();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [missing, setMissing] = useState(false);
  const [sel, setSel] = useState(() => params.get('dish') ?? data.dishes.find((d) => !d.lines.length)?.id ?? data.dishes[0]?.id ?? null);
  const s = q.trim().toLowerCase();
  const list = data.dishes.filter((d) => (cat === 'all' || d.categoryId === cat) && (!missing || !d.lines.length) && (!s || d.name.toLowerCase().includes(s)));
  const dish = data.dishes.find((d) => d.id === sel) ?? null;
  const pickDish = (id) => { setSel(id); router.replace(`/dashboard/recipes?dish=${id}`, { scroll: false }); };

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      <section aria-label="Dishes" className={`${card} p-3 lg:sticky lg:top-[102px]`}>
        <div className="flex gap-2"><SearchBox value={q} onChange={setQ} placeholder="Find a dish" /></div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="rc-cat">Category</label>
          <Select id="rc-cat" value={cat} onChange={(e) => setCat(e.target.value)} className="h-9 rounded-[8px] bg-white px-2 text-sm ring-1 ring-[#e6e6e9]">
            <option value="all">All categories</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <button type="button" aria-pressed={missing} onClick={() => setMissing((x) => !x)} className={chip(missing)}>No recipe yet</button>
        </div>
        <ul className="mt-2 max-h-[calc(100dvh-280px)] space-y-0.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
          {list.map((d) => {
            const p = pct(d.cost, d.price);
            return (
              <li key={d.id}>
                <button type="button" onClick={() => pickDish(d.id)} aria-current={sel === d.id ? 'true' : undefined}
                  className={`flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left ${sel === d.id ? 'bg-[#fdecea]' : 'hover:bg-[#f5f5f6]'}`}>
                  <Dish src={d.image} size={40} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{d.name}</span>
                    <span className="block text-xs text-[#5f5f66]">{d.lines.length ? `${d.lines.length} ingredient${d.lines.length === 1 ? '' : 's'}` : 'No recipe yet'}</span></span>
                  {d.lines.length ? (data.canCost && p != null ? <span className={`text-sm font-semibold ${costTone(p)}`}>{Math.round(p)}%</span> : <CheckCircle weight="fill" className="size-4 text-[#1c7549]" aria-label="Has a recipe" />)
                    : <Warning weight="fill" className="size-4 text-[#e0a106]" aria-label="No recipe" />}
                </button>
              </li>
            );
          })}
          {!list.length ? <li className="px-3 py-8 text-center text-sm text-[#8e8e95]">No dishes match.</li> : null}
        </ul>
      </section>
      {dish ? <RecipeEditor key={dish.id} dish={dish} stock={data.stock} canCost={data.canCost} /> : <div className={`${card} p-10 text-center text-sm text-[#5f5f66]`}>Add dishes on the Menu screen first.</div>}
    </div>
  );
}

function RecipeEditor({ dish, stock, canCost }) {
  const { act, toast } = useAct();
  const byId = useMemo(() => Object.fromEntries(stock.map((s) => [s.id, s])), [stock]);
  const start = () => dish.lines.filter((l) => byId[l.item]).map((l, i) => ({ key: `${l.item}-${i}`, item: l.item, amount: String(round(toSmall(l.qty, byId[l.item].unit))) }));
  const [lines, setLines] = useState(start);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { setLines(start()); /* new data from the server after saving */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dish.lines, stock]);
  const lineCost = (l) => { const s = byId[l.item]; return s && s.cost != null ? fromSmall(Number(l.amount) || 0, s.unit) * s.cost : 0; };
  const total = lines.reduce((t, l) => t + lineCost(l), 0);
  const p = pct(total, dish.price);
  const changed = JSON.stringify(lines.map((l) => [l.item, Number(l.amount)])) !== JSON.stringify(start().map((l) => [l.item, Number(l.amount)]));
  const used = new Set(lines.map((l) => l.item));
  const set = (i, patch) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const save = async () => {
    setErr('');
    if (lines.some((l) => !l.item)) return setErr('Pick an ingredient on every line, or remove the empty line');
    if (lines.some((l) => !(Number(l.amount) > 0))) return setErr('Type how much of each ingredient one plate uses');
    setSaving(true);
    const r = await act('save', () => saveRecipeAction(dish.id, lines.map((l) => ({ item: l.item, qty: fromSmall(Number(l.amount), byId[l.item].unit) }))), lines.length ? 'Recipe saved' : 'Recipe cleared');
    setSaving(false);
    if (!r?.ok) setErr(r?.error ?? 'Something went wrong');
  };

  return (
    <section aria-labelledby="recipe-title" className="min-w-0 space-y-4">
      <div className={`${card} flex flex-wrap items-center gap-4 p-4`}>
        <Dish src={dish.image} size={64} />
        <div className="min-w-0 flex-1">
          <h2 id="recipe-title" className="truncate font-display text-2xl text-[var(--color-base)]">{dish.name}</h2>
          <p className="text-sm text-[#5f5f66]">Sells for {rs(dish.price)} · what goes into one plate</p>
        </div>
        <Link href="/dashboard/menu" className={btnSoft}>Open the menu</Link>
      </div>

      {!stock.length ? (
        <div className={`${card} p-6`}>
          <Package weight="fill" className="size-8 text-[var(--color-base)]" aria-hidden />
          <h3 className="mt-3 text-lg font-semibold">Add your stock items first</h3>
          <p className="mt-1 text-sm text-[#5f5f66]">Recipes are made from the items you keep in stock: chicken, rice, oil and so on. Add them on the Inventory screen, then come back here.</p>
          <Link href="/dashboard/inventory" className={`${btnRed} mt-4`}><Plus weight="bold" className="size-4" aria-hidden />Add stock items</Link>
        </div>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className={`${card} p-4`}>
            <div className="hidden grid-cols-[minmax(0,1fr)_150px_90px_36px] gap-2 px-1 pb-2 text-xs font-medium text-[#5f5f66] sm:grid">
              <span>Ingredient</span><span>Per plate</span><span className="text-right">{canCost ? 'Cost' : ''}</span><span />
            </div>
            <ul className="space-y-2">
              {lines.map((l, i) => {
                const s = byId[l.item];
                return (
                  <li key={l.key} className="grid grid-cols-[minmax(0,1fr)_36px] items-center gap-2 rounded-[10px] bg-[#fafafa] p-2 sm:grid-cols-[minmax(0,1fr)_150px_90px_36px] sm:bg-transparent sm:p-0">
                    <Select value={l.item} onChange={(e) => set(i, { item: e.target.value })} aria-label="Ingredient" className={`${field} h-10`}>
                      {!l.item ? <option value="">Pick an ingredient</option> : null}
                      {stock.filter((x) => x.id === l.item || !used.has(x.id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                    </Select>
                    <button type="button" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label={`Remove ${s?.name ?? 'this line'}`} className="grid size-9 place-items-center rounded-full text-[#5f5f66] hover:bg-[#fdecea] hover:text-[#b82118] sm:order-last"><Trash className="size-4" /></button>
                    <NumberBox value={l.amount} onChange={(x) => set(i, { amount: x })} unit={s ? smallUnit(s.unit) : ''} label={`Amount of ${s?.name ?? 'ingredient'} per plate`} placeholder="0" className="h-10" />
                    <span className="text-right text-sm font-semibold">{canCost && s ? rs(lineCost(l)) : ''}</span>
                  </li>
                );
              })}
            </ul>
            {!lines.length ? <p className="rounded-[10px] bg-[#fafafa] px-4 py-6 text-center text-sm text-[#5f5f66]">No ingredients yet. Add what one plate of {dish.name} uses.</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" disabled={lines.length >= stock.length} onClick={() => setLines((ls) => [...ls, { key: Math.random().toString(36).slice(2), item: stock.find((x) => !used.has(x.id))?.id ?? '', amount: '' }])} className={btnSoft}><Plus className="size-4" aria-hidden />Add ingredient</button>
              <span className="text-xs text-[#5f5f66]">Weigh in grams and millilitres. Kilos and litres are worked out for you.</span>
            </div>
            <div className="mt-4"><ErrorNote>{err}</ErrorNote></div>
            <div className="mt-4 flex flex-wrap justify-end gap-3 border-t border-[#f0f0f2] pt-4">
              <button type="button" disabled={!changed || saving} onClick={() => { setLines(start()); setErr(''); }} className={btnLine}>Undo changes</button>
              <button type="button" disabled={!changed || saving} onClick={save} className={btnRed}>{saving ? 'Saving…' : 'Save recipe'}</button>
            </div>
          </div>

          {canCost ? (
            <aside aria-label="What one plate earns" className="space-y-3 xl:sticky xl:top-[102px]">
              <div className="rounded-[12px] bg-[var(--color-base)] p-5 text-cream">
                <p className="text-sm text-blush">Costs to make</p>
                <p className="font-display text-[2rem] leading-tight">{rs(total)}</p>
                <p className="mt-1 text-xs text-blush">{changed ? 'Not saved yet' : 'At today’s stock prices'}</p>
              </div>
              <div className={`${card} p-5`}>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-[#5f5f66]">Sells for</dt><dd className="font-semibold">{rs(dish.price)}</dd></div>
                  <div className="flex justify-between"><dt className="text-[#5f5f66]">Leaves you</dt><dd className="font-semibold">{rs(dish.price - total)}</dd></div>
                  <div className="flex justify-between"><dt className="text-[#5f5f66]">Food cost</dt><dd className={`font-semibold ${costTone(p)}`}>{p != null && lines.length ? `${Math.round(p)}%` : '—'}</dd></div>
                </dl>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#f0f0f2]" role="img" aria-label={p != null ? `Food cost ${Math.round(p)} percent of the price` : 'No cost yet'}>
                  <div className={`chart-x h-full rounded-full ${p == null ? '' : p <= 30 ? 'bg-[#1c7549]' : p <= 40 ? 'bg-[#e0a106]' : 'bg-[#d92b20]'}`} style={{ width: `${Math.min(100, p ?? 0)}%` }} />
                </div>
                <p className="mt-3 text-xs text-[#5f5f66]">Most restaurants aim for 30% or less. Over 40% means the price or the portion needs a look.</p>
              </div>
              {lines.length ? (
                <div className={`${card} p-5`}>
                  <p className="mb-2 text-sm font-semibold">Where the cost goes</p>
                  <ul className="space-y-2">
                    {[...lines].filter((l) => byId[l.item]).sort((a, b) => lineCost(b) - lineCost(a)).slice(0, 5).map((l) => (
                      <li key={l.key} className="text-xs">
                        <span className="flex justify-between"><span className="truncate">{byId[l.item].name}</span><span className="font-semibold">{total ? Math.round((lineCost(l) / total) * 100) : 0}%</span></span>
                        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-[#f0f0f2]"><span className="chart-x block h-full rounded-full bg-[#f0803c]" style={{ width: `${total ? (lineCost(l) / total) * 100 : 0}%` }} /></span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </aside>
          ) : (
            <aside className={`${card} p-5 text-sm text-[#5f5f66]`}><ListChecks weight="fill" className="mb-2 size-6 text-[var(--color-base)]" aria-hidden />Recipes keep the stock right: every plate sold takes these amounts off the shelf.</aside>
          )}
        </div>
      )}
      {toast}
    </section>
  );
}
