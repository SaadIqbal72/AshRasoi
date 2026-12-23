'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, BookOpen, Camera, CaretRight, Fire, ForkKnife, Image as ImageIcon, Leaf, ListBullets, Plus, SquaresFour, Star, Trash, X } from '@phosphor-icons/react';
import { createClient } from '@/global/lib/supabase/client';
import { Select } from '@/dashboard/components/Select';
import { Dish, useAct, rs } from '@/dashboard/waiter-and-cashier/components/ui';
import { Switch, barGhost, barRed } from '@/dashboard/ai/components/bits';
import { deleteCategoryAction, deleteDishAction, photoUploadAction, reorderAction, saveCategoryAction, saveDishAction, setDishOnAction } from '@/dashboard/stock/lib/actions';
import { costTone } from '@/dashboard/stock/lib/options';
import { btnLine, btnRed, btnSoft, card, chip, field, hint, lbl } from '@/dashboard/stock/lib/styles';
import { ErrorNote, NumberBox, SearchBox, Sheet } from './kit';

const NEW = 'menu:new', CATS = 'menu:categories';
export function AddDishButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(NEW))} className={barRed}><Plus weight="bold" className="size-4" aria-hidden />Add dish</button>;
}
export function CategoriesButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(CATS))} className={barGhost}><ListBullets className="size-4" aria-hidden /><span className="hidden sm:inline">Categories</span></button>;
}

const FILTERS = [['all', 'All'], ['on', 'On the menu'], ['off', 'Sold out'], ['photo', 'No photo'], ['recipe', 'No recipe']];
const share = (m) => (m.cost != null && m.price > 0 ? (m.cost / m.price) * 100 : null);

/** Every dish, by category, with a switch to sell it or not and a popup to change it. */
export function MenuBoard({ data }) {
  const { act, busy, toast } = useAct();
  const [cat, setCat] = useState('all');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [view, setView] = useState('grid');
  const [open, setOpen] = useState(null); // a dish, or {} for a new one
  const [cats, setCats] = useState(false);
  const canEdit = data.canEdit;
  useEffect(() => {
    const o = () => setOpen({}), c = () => setCats(true);
    window.addEventListener(NEW, o); window.addEventListener(CATS, c);
    return () => { window.removeEventListener(NEW, o); window.removeEventListener(CATS, c); };
  }, []);
  const catName = useMemo(() => Object.fromEntries(data.categories.map((c) => [c.id, c.name])), [data.categories]);
  const s = q.trim().toLowerCase();
  const list = data.items.filter((m) => (cat === 'all' || m.categoryId === cat) && (!s || m.name.toLowerCase().includes(s))
    && (filter === 'all' || (filter === 'on' && m.available) || (filter === 'off' && !m.available) || (filter === 'photo' && !m.image) || (filter === 'recipe' && !m.recipe)));
  const flip = (m) => act(m.id, () => setDishOnAction(m.id, !m.available), m.available ? `${m.name} is sold out` : `${m.name} is back on`);
  const groups = cat === 'all' && !s && filter === 'all' ? data.categories.map((c) => [c, list.filter((m) => m.categoryId === c.id)]).filter(([, l]) => l.length) : [[null, list]];

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Categories" className={`${card} p-2 xl:sticky xl:top-[102px]`}>
        <ul className="flex gap-1 overflow-x-auto [scrollbar-width:none] xl:flex-col">
          {[{ id: 'all', name: 'All dishes', count: data.items.length }, ...data.categories].map((c) => (
            <li key={c.id}><button type="button" onClick={() => setCat(c.id)} aria-current={cat === c.id ? 'true' : undefined}
              className={`flex h-10 w-full items-center gap-2 whitespace-nowrap rounded-[8px] px-3 text-left text-sm font-medium ${cat === c.id ? 'bg-[#fdecea] text-[#b82118]' : 'text-[#3a3a3e] hover:bg-[#f5f5f6]'}`}>
              <span className="flex-1 truncate">{c.name}</span><span className={`rounded-full px-2 text-xs ${cat === c.id ? 'bg-white' : 'bg-[#f0f0f2]'}`}>{c.count}</span>
            </button></li>
          ))}
        </ul>
        {canEdit ? <button type="button" onClick={() => setCats(true)} className="mt-1 hidden h-10 w-full items-center gap-2 rounded-[8px] px-3 text-sm font-semibold text-[#5f5f66] hover:bg-[#f5f5f6] xl:flex"><ListBullets className="size-4" aria-hidden />Change categories</button> : null}
      </nav>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={q} onChange={setQ} placeholder="Find a dish" />
          <div className="flex gap-1.5 overflow-x-auto [scrollbar-width:none]" role="group" aria-label="Show">
            {FILTERS.filter(([k]) => k !== 'recipe' || canEdit).map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)} className={chip(filter === k)}>{l}</button>)}
          </div>
          <div className="ml-auto flex rounded-[10px] bg-white p-1 ring-1 ring-[#e6e6e9]" role="group" aria-label="Layout">
            {[['grid', SquaresFour, 'Cards'], ['list', ListBullets, 'List']].map(([k, I, l]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} title={l} className={`grid size-8 place-items-center rounded-[7px] ${view === k ? 'bg-[var(--color-base)] text-cream' : 'text-[#5f5f66] hover:bg-[#f5f5f6]'}`}><I className="size-4" aria-label={l} /></button>)}
          </div>
        </div>

        {!list.length ? (
          <div className={`${card} grid place-items-center px-6 py-14 text-center`}>
            <ForkKnife className="size-9 text-[#d5d5da]" aria-hidden />
            <p className="mt-3 font-semibold">{data.items.length ? 'No dishes match' : 'Your menu is empty'}</p>
            <p className="mt-1 text-sm text-[#5f5f66]">{data.items.length ? 'Try another category or clear the search.' : canEdit ? 'Add your first category, then your dishes.' : 'Ask a manager to add dishes.'}</p>
          </div>
        ) : groups.map(([c, l]) => (
          <section key={c?.id ?? 'list'} aria-label={c?.name ?? 'Dishes'}>
            {c ? <h2 className="mb-2.5 mt-1 flex items-baseline gap-2 text-lg font-semibold">{c.name}<span className="text-sm font-normal text-[#8e8e95]">{l.length}</span></h2> : null}
            {view === 'grid' ? (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {l.map((m) => <DishCard key={m.id} m={m} canEdit={canEdit} busy={busy === m.id} onOpen={() => setOpen(m)} onFlip={() => flip(m)} />)}
              </ul>
            ) : (
              <div className={`${card} overflow-x-auto`}>
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead><tr className="border-b border-[#f0f0f2] text-xs text-[#5f5f66]"><th className="px-4 py-2.5 font-medium">Dish</th><th className="px-3 font-medium">Category</th><th className="px-3 text-right font-medium">Price</th>{canEdit ? <th className="px-3 text-right font-medium">Food cost</th> : null}<th className="px-3 text-right font-medium">Sold, 30 days</th><th className="px-4 text-right font-medium">On the menu</th></tr></thead>
                  <tbody className="divide-y divide-[#f0f0f2]">
                    {l.map((m) => (
                      <tr key={m.id} className="hover:bg-[#fafafa]">
                        <td className="px-4 py-2.5"><button type="button" onClick={() => setOpen(m)} className="flex items-center gap-3 text-left font-semibold hover:underline"><Dish src={m.image} size={36} />{m.name}</button></td>
                        <td className="px-3 text-[#5f5f66]">{catName[m.categoryId]}</td>
                        <td className="px-3 text-right font-semibold">{rs(m.price)}</td>
                        {canEdit ? <td className={`px-3 text-right font-semibold ${costTone(share(m))}`}>{share(m) != null ? `${Math.round(share(m))}%` : <span className="font-normal text-[#8e8e95]">No recipe</span>}</td> : null}
                        <td className="px-3 text-right">{m.sold}</td>
                        <td className="px-4"><span className="flex justify-end"><Switch on={m.available} disabled={busy === m.id} onChange={() => flip(m)} label={`${m.name} can be ordered`} /></span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>
      {open ? <DishForm dish={open.id ? open : null} data={data} startCat={cat !== 'all' ? cat : data.categories[0]?.id} onClose={() => setOpen(null)} /> : null}
      {cats ? <CategoryManager categories={data.categories} onClose={() => setCats(false)} /> : null}
      {toast}
    </div>
  );
}

function DishCard({ m, canEdit, busy, onOpen, onFlip }) {
  const sh = share(m);
  return (
    <li className={`${card} group flex flex-col overflow-hidden`}>
      <button type="button" onClick={onOpen} className="relative block aspect-[4/3] w-full overflow-hidden bg-[#f5f5f6] text-left" aria-label={`Open ${m.name}`}>
        {m.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.image} alt="" loading="lazy" className={`size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${m.available ? '' : 'grayscale'}`} />
        ) : <span className="grid size-full place-items-center text-[#c4c4c9]"><ImageIcon className="size-10" aria-hidden /></span>}
        <span className="absolute left-2 top-2 flex flex-wrap gap-1">
          {m.signature ? <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-ink"><Star weight="fill" className="size-3" aria-hidden />Signature</span> : null}
          {m.spicy ? <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#b82118]"><Fire weight="fill" className="size-3" aria-hidden />Spicy</span> : null}
          {m.vegetarian ? <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#1c7549]"><Leaf weight="fill" className="size-3" aria-hidden />Veg</span> : null}
        </span>
        {!m.available ? <span className="absolute inset-x-0 bottom-0 bg-[#2a0509]/80 py-1.5 text-center text-xs font-bold uppercase tracking-wider text-white">Sold out</span> : null}
      </button>
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={onOpen} className="min-w-0 text-left font-semibold leading-snug hover:underline">{m.name}</button>
          <span className="shrink-0 font-display text-lg leading-tight text-[var(--color-base)]">{rs(m.price)}</span>
        </div>
        <div className="mt-auto flex items-center gap-2 text-xs text-[#5f5f66]">
          <span>{m.sold} sold</span>
          {canEdit ? <><span aria-hidden>·</span>{sh != null ? <span className={`font-semibold ${costTone(sh)}`}>{Math.round(sh)}% food cost</span> : <span className="text-[#8e8e95]">No recipe</span>}</> : null}
          <span className="ml-auto"><Switch on={m.available} disabled={busy} onChange={onFlip} label={`${m.name} can be ordered`} /></span>
        </div>
      </div>
    </li>
  );
}

const emptyGroup = () => ({ key: Math.random().toString(36).slice(2), name: '', required: false, options: [{ key: 'o0', name: '', price: '0' }] });

/** Add or change a dish: photo, words, price, tags and the choices guests pick from. */
function DishForm({ dish, data, startCat, onClose }) {
  const canEdit = data.canEdit;
  const [v, setV] = useState(() => ({
    name: dish?.name ?? '', categoryId: dish?.categoryId ?? startCat ?? '', price: dish ? String(dish.price) : '', minutes: String(dish?.minutes ?? 15),
    short: dish?.short ?? '', description: dish?.description ?? '', available: dish?.available ?? true,
    popular: !!dish?.popular, signature: !!dish?.signature, spicy: !!dish?.spicy, vegetarian: !!dish?.vegetarian,
  }));
  const [groups, setGroups] = useState(() => (dish?.groups ?? []).map((g) => ({ key: g.id, name: g.name, required: g.required, options: g.options.map((o) => ({ key: o.id, name: o.name, price: String(o.price) })) })));
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(dish?.image ?? null);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const pick = useRef(null);
  const { act, toast } = useAct();
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  useEffect(() => () => { if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview); }, [preview]);
  const choose = (f) => {
    setErr('');
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setErr('Use a JPG, PNG or WebP photo.');
    if (f.size > 5 * 1024 * 1024) return setErr('The photo is bigger than 5 MB.');
    setFile(f); setPreview(URL.createObjectURL(f));
  };
  const cost = dish?.cost, price = Number(v.price) || 0;
  const save = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    setErr(''); setSaving(true);
    let image = null;
    if (file) {
      const u = await photoUploadAction(file.type, file.size);
      if (!u.ok) { setSaving(false); return setErr(u.error); }
      const up = await createClient().storage.from('menu-images').uploadToSignedUrl(u.data.path, u.data.token, file, { contentType: file.type });
      if (up.error) { setSaving(false); return setErr('The photo could not be uploaded. Please try again.'); }
      image = u.data.url;
    }
    const r = await act('save', () => saveDishAction(dish?.id ?? null, { ...v, image, groups: groups.map((g) => ({ name: g.name, required: g.required, options: g.options })) }), dish ? 'Dish saved' : 'Dish added');
    setSaving(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };
  const remove = async () => {
    if (!window.confirm(`Remove ${dish.name} from the menu? This cannot be undone.`)) return;
    const r = await act('del', () => deleteDishAction(dish.id), 'Dish removed');
    if (r?.ok) onClose(); else setErr(r?.error ?? '');
  };
  const setGroup = (i, patch) => setGroups((gs) => gs.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  const setOption = (i, k, patch) => setGroup(i, { options: groups[i].options.map((o, j) => (j === k ? { ...o, ...patch } : o)) });

  return (
    <Sheet wide title={dish ? (canEdit ? 'Change dish' : dish.name) : 'Add a dish'} sub={dish ? 'Changes show at the till, on QR menus and on the website' : 'It goes on the till, QR menus and the website when saved'} icon={ForkKnife} onClose={onClose} onSubmit={save}
      footer={canEdit ? <>
        {dish ? <button type="button" onClick={remove} className="mr-auto inline-flex h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-[#b82118] hover:bg-[#fdecea]"><Trash className="size-4" aria-hidden />Remove</button> : null}
        <button type="button" onClick={onClose} className={btnLine}>Cancel</button>
        <button type="submit" disabled={saving} className={btnRed}>{saving ? 'Saving…' : dish ? 'Save dish' : 'Add dish'}</button>
      </> : <button type="button" onClick={onClose} className={btnLine}>Close</button>}>
      <fieldset disabled={!canEdit} className="grid gap-6 md:grid-cols-[240px_minmax(0,1fr)]">
        <div className="space-y-3">
          <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files?.[0]); }}
            className="relative grid aspect-square place-items-center overflow-hidden rounded-[14px] border-2 border-dashed border-[#d5d5da] bg-[#fafafa]">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="absolute inset-0 size-full object-cover" />
            ) : <span className="px-4 text-center text-sm text-[#5f5f66]"><Camera className="mx-auto mb-2 size-8 text-[#d92b20]" aria-hidden />Drop a photo here</span>}
          </div>
          {canEdit ? <button type="button" onClick={() => pick.current?.click()} className={`${btnSoft} w-full justify-center`}><Camera className="size-4" aria-hidden />{preview ? 'Change photo' : 'Choose photo'}</button> : null}
          <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => choose(e.target.files?.[0])} />
          <p className="text-xs text-[#5f5f66]">Square photos look best. JPG, PNG or WebP, up to 5 MB.</p>
          {dish && canEdit ? (
            <div className="rounded-[12px] bg-[#fbf3e1] p-3.5 text-sm">
              <p className="font-semibold text-[#5c4508]">One plate</p>
              {cost != null ? <dl className="mt-1.5 space-y-1">
                <div className="flex justify-between"><dt className="text-[#5f5f66]">Costs to make</dt><dd className="font-semibold">{rs(cost)}</dd></div>
                <div className="flex justify-between"><dt className="text-[#5f5f66]">Leaves you</dt><dd className="font-semibold">{rs(price - cost)}</dd></div>
                <div className="flex justify-between"><dt className="text-[#5f5f66]">Food cost</dt><dd className={`font-semibold ${costTone(price ? (cost / price) * 100 : null)}`}>{price ? `${Math.round((cost / price) * 100)}%` : '—'}</dd></div>
              </dl> : <p className="mt-1 text-[#5f5f66]">Add a recipe to see what it costs to make.</p>}
              <Link href={`/dashboard/recipes?dish=${dish.id}`} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#b82118] hover:underline">{dish.recipe ? 'Open the recipe' : 'Add a recipe'}<CaretRight className="size-3.5" aria-hidden /></Link>
            </div>
          ) : null}
        </div>

        <div className="space-y-4">
          <label className="block"><span className={lbl}>Name</span><input required minLength={2} maxLength={60} value={v.name} onChange={set('name')} placeholder="Chicken karahi" className={field} /></label>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block sm:col-span-1"><span className={lbl}>Category</span>
              <Select required value={v.categoryId} onChange={set('categoryId')} className={field}>{!v.categoryId ? <option value="">Pick one</option> : null}{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
            </label>
            <label className="block"><span className={lbl}>Price</span><NumberBox required min={1} step={10} before="Rs" value={v.price} onChange={set('price')} label="Price in rupees" placeholder="1,450" /></label>
            <label className="block"><span className={lbl}>Ready in</span><NumberBox required min={1} step={1} unit="min" value={v.minutes} onChange={set('minutes')} label="Minutes to cook" /></label>
          </div>
          <label className="block"><span className={lbl}>One line under the name</span><input maxLength={120} value={v.short} onChange={set('short')} placeholder="Half chicken, tomato, green chilli" className={field} /></label>
          <label className="block"><span className={lbl}>Description <span className="font-normal text-[#8e8e95]">(optional)</span></span>
            <textarea rows={3} maxLength={600} value={v.description} onChange={set('description')} placeholder="Cooked to order in an iron karahi over charcoal…" className={`${field} h-auto py-2.5`} />
            <span className={hint}>Shown on the dish page of the website and in the QR menu.</span>
          </label>

          <div>
            <span className={lbl}>Tags</span>
            <div className="flex flex-wrap gap-2">
              {[['signature', 'Signature', Star], ['popular', 'Guests love it', BookOpen], ['spicy', 'Spicy', Fire], ['vegetarian', 'Vegetarian', Leaf]].map(([k, l, I]) => (
                <button key={k} type="button" aria-pressed={v[k]} onClick={() => setV((x) => ({ ...x, [k]: !x[k] }))} className={chip(v[k])}><I weight={v[k] ? 'fill' : 'regular'} className="size-4" aria-hidden />{l}</button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 rounded-[12px] bg-[#f5f5f6] px-4 py-3">
            <span><span className="block text-sm font-medium">On the menu</span><span className="block text-xs text-[#5f5f66]">Off means sold out: guests see it but cannot order</span></span>
            <Switch on={v.available} onChange={(on) => setV((x) => ({ ...x, available: on }))} label="On the menu" disabled={!canEdit} />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span><span className="block text-sm font-medium">Choices</span><span className="block text-xs text-[#5f5f66]">Like portion size, spice level or extras. Prices add to the dish price.</span></span>
              {canEdit && groups.length < 8 ? <button type="button" onClick={() => setGroups((g) => [...g, emptyGroup()])} className={btnSoft}><Plus className="size-4" aria-hidden />Add group</button> : null}
            </div>
            <div className="space-y-3">
              {groups.map((g, i) => (
                <div key={g.key} className="rounded-[12px] p-3.5 ring-1 ring-[#e6e6e9]">
                  <div className="flex flex-wrap items-center gap-2">
                    <input aria-label="Group name" required value={g.name} onChange={(e) => setGroup(i, { name: e.target.value })} maxLength={40} placeholder="Portion" className={`${field} h-10 flex-1 font-semibold`} />
                    <label className="inline-flex items-center gap-2 text-sm text-[#3a3a3e]"><input type="checkbox" checked={g.required} onChange={(e) => setGroup(i, { required: e.target.checked })} className="size-4 accent-[#d92b20]" />Guests must pick one</label>
                    {canEdit ? <button type="button" onClick={() => setGroups((gs) => gs.filter((_, j) => j !== i))} aria-label={`Remove ${g.name || 'this group'}`} className="grid size-9 place-items-center rounded-full text-[#5f5f66] hover:bg-[#fdecea] hover:text-[#b82118]"><Trash className="size-4" /></button> : null}
                  </div>
                  <ul className="mt-2.5 space-y-2">
                    {g.options.map((o, k) => (
                      <li key={o.key} className="flex items-center gap-2">
                        <input aria-label="Choice" required value={o.name} onChange={(e) => setOption(i, k, { name: e.target.value })} maxLength={40} placeholder={k ? 'Full' : 'Half'} className={`${field} h-10 flex-1`} />
                        <NumberBox before="+ Rs" step={10} min={-100000} value={o.price} onChange={(x) => setOption(i, k, { price: x })} label="Extra price" className="h-10 w-36" />
                        {canEdit && g.options.length > 1 ? <button type="button" onClick={() => setGroup(i, { options: g.options.filter((_, j) => j !== k) })} aria-label={`Remove ${o.name || 'this choice'}`} className="grid size-9 shrink-0 place-items-center rounded-full text-[#8e8e95] hover:bg-[#f0f0f2]"><X className="size-4" /></button> : <span className="size-9 shrink-0" />}
                      </li>
                    ))}
                  </ul>
                  {canEdit ? <button type="button" onClick={() => setGroup(i, { options: [...g.options, { key: Math.random().toString(36).slice(2), name: '', price: '0' }] })} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-[#b82118] hover:underline"><Plus className="size-3.5" aria-hidden />Add a choice</button> : null}
                </div>
              ))}
              {!groups.length ? <p className="rounded-[10px] bg-[#fafafa] px-4 py-3 text-sm text-[#8e8e95]">No choices. Guests order it as it is.</p> : null}
            </div>
          </div>
          <ErrorNote>{err}</ErrorNote>
        </div>
      </fieldset>
      {toast}
    </Sheet>
  );
}

/** Add, rename, order and remove categories. */
function CategoryManager({ categories, onClose }) {
  const { act, busy, toast } = useAct();
  const [list, setList] = useState(categories);
  const [name, setName] = useState('');
  const [edit, setEdit] = useState({});
  const [err, setErr] = useState('');
  useEffect(() => setList(categories), [categories]);
  const add = async (e) => {
    e.preventDefault(); setErr('');
    const r = await act('add', () => saveCategoryAction(null, name), 'Category added');
    if (r?.ok) setName(''); else setErr(r?.error ?? '');
  };
  const rename = async (c) => {
    const n = (edit[c.id] ?? '').trim();
    if (!n || n === c.name) return setEdit((x) => { const y = { ...x }; delete y[c.id]; return y; });
    const r = await act(c.id, () => saveCategoryAction(c.id, n), 'Category renamed');
    if (r?.ok) setEdit((x) => { const y = { ...x }; delete y[c.id]; return y; }); else setErr(r?.error ?? '');
  };
  const move = async (i, d) => {
    const next = [...list]; const [c] = next.splice(i, 1); next.splice(i + d, 0, c);
    setList(next);
    const r = await act('move', () => reorderAction('categories', next.map((x) => x.id)));
    if (!r?.ok) setList(list);
  };
  const remove = async (c) => {
    if (!window.confirm(`Remove the category ${c.name}?`)) return;
    const r = await act(c.id, () => deleteCategoryAction(c.id), 'Category removed');
    if (!r?.ok) setErr(r?.error ?? '');
  };
  return (
    <Sheet title="Categories" sub="The order here is the order on every menu" icon={ListBullets} onClose={onClose} footer={<button type="button" onClick={onClose} className={btnLine}>Done</button>}>
      <ul className="divide-y divide-[#f0f0f2]">
        {list.map((c, i) => (
          <li key={c.id} className="flex items-center gap-2 py-2">
            <span className="flex flex-col">
              <button type="button" disabled={i === 0 || busy === 'move'} onClick={() => move(i, -1)} aria-label={`Move ${c.name} up`} className="grid size-6 place-items-center rounded text-[#5f5f66] hover:bg-[#f0f0f2] disabled:opacity-30"><ArrowUp className="size-3.5" /></button>
              <button type="button" disabled={i === list.length - 1 || busy === 'move'} onClick={() => move(i, 1)} aria-label={`Move ${c.name} down`} className="grid size-6 place-items-center rounded text-[#5f5f66] hover:bg-[#f0f0f2] disabled:opacity-30"><ArrowDown className="size-3.5" /></button>
            </span>
            {edit[c.id] !== undefined ? (
              <input autoFocus aria-label={`New name for ${c.name}`} value={edit[c.id]} maxLength={40} onChange={(e) => setEdit((x) => ({ ...x, [c.id]: e.target.value }))}
                onBlur={() => rename(c)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); rename(c); } if (e.key === 'Escape') { e.stopPropagation(); setEdit((x) => { const y = { ...x }; delete y[c.id]; return y; }); } }} className={`${field} h-10 flex-1`} />
            ) : (
              <button type="button" onClick={() => setEdit((x) => ({ ...x, [c.id]: c.name }))} className="flex-1 truncate text-left font-medium hover:underline" title="Rename">{c.name}</button>
            )}
            <span className="text-xs text-[#8e8e95]">{c.count} {c.count === 1 ? 'dish' : 'dishes'}</span>
            <button type="button" disabled={busy === c.id || c.count > 0} onClick={() => remove(c)} title={c.count ? 'Move or remove its dishes first' : 'Remove'} aria-label={`Remove ${c.name}`} className="grid size-9 place-items-center rounded-full text-[#5f5f66] hover:bg-[#fdecea] hover:text-[#b82118] disabled:opacity-30 disabled:hover:bg-transparent"><Trash className="size-4" /></button>
          </li>
        ))}
        {!list.length ? <li className="py-4 text-sm text-[#8e8e95]">No categories yet.</li> : null}
      </ul>
      <form onSubmit={add} className="mt-4 flex gap-2">
        <input required minLength={2} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="New category, like Grills" aria-label="New category" className={`${field} flex-1`} />
        <button type="submit" disabled={busy === 'add'} className={btnRed}><Plus weight="bold" className="size-4" aria-hidden />Add</button>
      </form>
      <div className="mt-3"><ErrorNote>{err}</ErrorNote></div>
      {toast}
    </Sheet>
  );
}
