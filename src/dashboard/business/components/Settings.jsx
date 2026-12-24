'use client';
import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, CaretRight, Info, Percent, Plus, Storefront, Tag, Trash, UsersThree } from '@/global/components/icons';
import { Select } from '@/dashboard/components/Select';
import { rs, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { Switch } from '@/dashboard/ai/components/bits';
import { ErrorNote, NumberBox, Sheet } from '@/dashboard/stock/components/kit';
import { btnLine, btnRed, btnSoft, card, field, hint, lbl, th } from '@/dashboard/stock/lib/styles';
import { deleteCodeAction, saveCodeAction, saveSettingsAction } from '@/dashboard/business/lib/actions';
import { KINDS } from '@/dashboard/business/lib/options';

const TZ = 'Asia/Karachi';
const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }) : null);
const pkDay = (iso) => (iso ? new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ }) : '');

/** The restaurant's name and kind, tax, delivery fee and test payments. Only the owner can save. */
export function RestaurantForm({ data }) {
  const r = data.restaurant, can = data.canEdit;
  const { act, toast } = useAct();
  const [v, setV] = useState({ name: r.name, kind: r.kind, taxRate: String(r.taxRate), deliveryFee: String(r.deliveryFee), testMode: r.testMode });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const dirty = v.name !== r.name || v.kind !== r.kind || Number(v.taxRate) !== r.taxRate || Number(v.deliveryFee) !== r.deliveryFee || v.testMode !== r.testMode;
  const save = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    const res = await act('save', () => saveSettingsAction(v), 'Settings saved');
    setSaving(false);
    if (!res?.ok) setErr(res?.error ?? 'Something went wrong');
  };
  const example = 2000, tax = (example * (Number(v.taxRate) || 0)) / 100;

  return (
    <form onSubmit={save} className="space-y-5">
      <section aria-labelledby="place" className={`${card} p-5`}>
        <h2 id="place" className="flex items-center gap-2 text-lg font-semibold"><Storefront className="size-5 text-[#8a6a12]" aria-hidden />Restaurant</h2>
        <p className="mt-0.5 text-sm text-[#5f5f66]">Shown on the website, the QR menu and every receipt.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={lbl}>Name</span><input required minLength={2} maxLength={60} value={v.name} onChange={(e) => setV((x) => ({ ...x, name: e.target.value }))} disabled={!can} className={field} /></label>
          <label className="block"><span className={lbl}>Kind of place</span>
            <Select value={v.kind} onChange={(e) => setV((x) => ({ ...x, kind: e.target.value }))} disabled={!can} className={field}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
          </label>
          <div><span className={lbl}>Web address</span><p className="flex h-11 items-center rounded-[10px] bg-[#f5f5f6] px-3.5 text-[15px] text-[#5f5f66]">…/{r.slug}</p><span className={hint}>Fixed, so printed QR codes keep working.</span></div>
          <div><span className={lbl}>Money in</span><p className="flex h-11 items-center rounded-[10px] bg-[#f5f5f6] px-3.5 text-[15px] text-[#5f5f66]">{r.currency === 'PKR' ? 'Pakistani rupees (Rs)' : r.currency}</p>{r.since ? <span className={hint}>On Ash Rasoi since {day(r.since)}.</span> : null}</div>
        </div>
      </section>

      <section aria-labelledby="money" className={`${card} p-5`}>
        <h2 id="money" className="flex items-center gap-2 text-lg font-semibold"><Percent className="size-5 text-[#8a6a12]" aria-hidden />Charges</h2>
        <p className="mt-0.5 text-sm text-[#5f5f66]">Added to new orders at every branch. Orders already placed keep what they were charged.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={lbl}>Sales tax</span><NumberBox value={v.taxRate} onChange={(x) => setV((s) => ({ ...s, taxRate: x }))} unit="%" step="0.01" label="Sales tax in percent" required disabled={!can} />
            <span className={hint}>A {rs(example)} bill gets {rs(tax)} tax, {rs(example + tax)} in all.</span></label>
          <label className="block"><span className={lbl}>Delivery fee</span><NumberBox value={v.deliveryFee} onChange={(x) => setV((s) => ({ ...s, deliveryFee: x }))} before="Rs" step="1" label="Delivery fee in rupees" required disabled={!can} />
            <span className={hint}>Added to every delivery order. Use 0 for free delivery.</span></label>
        </div>
        <div className="mt-4 flex items-center justify-between gap-4 rounded-[10px] bg-[#f8f8f9] px-4 py-3">
          <span><span className="block text-sm font-semibold">Test payments</span><span className="block text-xs text-[#5f5f66]">{v.testMode ? 'Card and wallet payments are pretend; no money moves. Turn off when you go live.' : 'Payments are real. Guests are charged.'}</span></span>
          <Switch on={v.testMode} onChange={(on) => setV((x) => ({ ...x, testMode: on }))} label="Test payments" disabled={!can} />
        </div>
      </section>

      {can ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <ErrorNote>{err}</ErrorNote>
          {dirty ? <button type="button" onClick={() => setV({ name: r.name, kind: r.kind, taxRate: String(r.taxRate), deliveryFee: String(r.deliveryFee), testMode: r.testMode })} className={btnLine}>Undo changes</button> : null}
          <button type="submit" disabled={saving || !dirty} className={btnRed}>{saving ? 'Saving…' : 'Save settings'}</button>
        </div>
      ) : <p className="flex items-center gap-2 text-sm text-[#5f5f66]"><Info className="size-4" aria-hidden />Only the owner can change these.</p>}
      {toast}
    </form>
  );
}

/** Discount codes guests type at checkout, with how often each was used. */
export function DiscountCodes({ codes }) {
  const { act, busy, toast } = useAct();
  const [open, setOpen] = useState(null);
  const flip = (c, on) => act(`flip-${c.id}`, () => saveCodeAction(c.id, { code: c.code, percent: c.percent, until: pkDay(c.until), active: on }), on ? `${c.code} is on` : `${c.code} is off`);
  const expired = (c) => c.until && new Date(c.until) < new Date();

  return (
    <section aria-labelledby="codes" className={`${card} p-5`}>
      <div className="flex items-center justify-between gap-3">
        <span><h2 id="codes" className="flex items-center gap-2 text-lg font-semibold"><Tag className="size-5 text-[#8a6a12]" aria-hidden />Discount codes</h2><span className="block text-sm text-[#5f5f66]">Guests type these at checkout for money off.</span></span>
        <button type="button" onClick={() => setOpen({})} className={btnSoft}><Plus className="size-4" aria-hidden />New code</button>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[400px] text-sm">
          <thead><tr className="bg-[#fdecea] text-left">{['Code', 'Off', 'Used', 'Ends', 'On'].map((h, i, a) => <th key={h} className={`${th} ${i === 0 ? 'rounded-l-[8px]' : ''} ${i === a.length - 1 ? 'rounded-r-[8px] text-right' : ''}`}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-[#f0f0f2]">
            {codes.map((c) => (
              <tr key={c.id}>
                <td className="px-3 py-3"><button type="button" onClick={() => setOpen(c)} className="rounded-[6px] bg-[#f5f5f6] px-2 py-1 font-mono text-[13px] font-semibold tracking-wide hover:bg-[#ebebee]">{c.code}</button></td>
                <td className="px-3 py-3 font-semibold">{c.percent}%</td>
                <td className="whitespace-nowrap px-3 py-3">{c.uses} {c.uses === 1 ? 'time' : 'times'}{c.given ? <span className="block text-xs text-[#5f5f66]">{rs(c.given)} off</span> : null}</td>
                <td className="whitespace-nowrap px-3 py-3">{c.until ? <span className={expired(c) ? 'text-[#b82118]' : ''}>{expired(c) ? 'Ended ' : ''}{day(c.until)}</span> : <span className="text-[#8e8e95]">No end date</span>}</td>
                <td className="px-3 py-3"><span className="flex justify-end"><Switch on={c.active} onChange={(on) => flip(c, on)} label={`${c.code} on`} disabled={busy === `flip-${c.id}`} /></span></td>
              </tr>
            ))}
            {!codes.length ? <tr><td colSpan={5} className="px-3 py-10 text-center text-[#5f5f66]">No codes yet. Make one for a festival, a new branch or regulars.</td></tr> : null}
          </tbody>
        </table>
      </div>
      {open ? <CodeSheet code={open.id ? open : null} onClose={() => setOpen(null)} /> : null}
      {toast}
    </section>
  );
}

function CodeSheet({ code, onClose }) {
  const { act, toast } = useAct();
  const [v, setV] = useState({ code: code?.code ?? '', percent: code ? String(code.percent) : '10', until: pkDay(code?.until), active: code?.active ?? true });
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const save = async (e) => {
    e.preventDefault(); setErr(''); setSaving(true);
    const r = await act('save', () => saveCodeAction(code?.id ?? null, v), code ? 'Code saved' : 'Code added');
    setSaving(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };
  const remove = async () => {
    if (!window.confirm(`Delete ${code.code}? Orders that used it keep their discount.`)) return;
    const r = await act('del', () => deleteCodeAction(code.id), 'Code deleted');
    if (r?.ok) onClose(); else setErr(r?.error ?? '');
  };
  return (
    <Sheet title={code ? `Change ${code.code}` : 'New discount code'} sub="Percent off an order at checkout" icon={Tag} onClose={onClose} onSubmit={save}
      footer={<>
        {code ? <button type="button" onClick={remove} className="mr-auto inline-flex h-11 items-center gap-2 rounded-[10px] px-3 text-sm font-semibold text-[#b82118] hover:bg-[#fdecea]"><Trash className="size-4" aria-hidden />Delete</button> : null}
        <button type="button" onClick={onClose} className={btnLine}>Cancel</button>
        <button type="submit" disabled={saving} className={btnRed}>{saving ? 'Saving…' : code ? 'Save code' : 'Add code'}</button>
      </>}>
      <div className="space-y-4">
        <label className="block"><span className={lbl}>Code</span>
          <input required pattern="[A-Za-z0-9_\-]{3,20}" title="3 to 20 letters and numbers" maxLength={20} value={v.code} onChange={(e) => setV((x) => ({ ...x, code: e.target.value.toUpperCase().replace(/\s/g, '') }))} placeholder="EID20" className={`${field} font-mono uppercase tracking-wide`} />
          <span className={hint}>3 to 20 letters and numbers.</span></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className={lbl}>Money off</span><NumberBox value={v.percent} onChange={(x) => setV((s) => ({ ...s, percent: x }))} unit="%" step="1" min={1} label="Percent off" required /></label>
          <label className="block"><span className={lbl}>Last day <span className="font-normal text-[#8e8e95]">(optional)</span></span><input type="date" value={v.until} onChange={(e) => setV((x) => ({ ...x, until: e.target.value }))} className={field} /></label>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-[10px] bg-[#f8f8f9] px-4 py-3">
          <span><span className="block text-sm font-semibold">Guests can use it</span><span className="block text-xs text-[#5f5f66]">Turn off to pause it without deleting.</span></span>
          <Switch on={v.active} onChange={(on) => setV((x) => ({ ...x, active: on }))} label="Guests can use it" />
        </div>
        <ErrorNote>{err}</ErrorNote>
      </div>
      {toast}
    </Sheet>
  );
}

/** Quick links to the other places things are set up. */
export function SetupLinks({ counts }) {
  const rows = [
    ['/dashboard/branches', Storefront, 'Branches', `${counts.branches} ${counts.branches === 1 ? 'branch' : 'branches'}, addresses and hours`],
    ['/dashboard/team', UsersThree, 'Team', `${counts.staff} people, roles and PINs`],
    ['/dashboard/menu', BookOpen, 'Menu', `${counts.dishes} dishes, prices and photos`],
  ];
  return (
    <section aria-labelledby="more" className={`${card} p-5`}>
      <h2 id="more" className="text-lg font-semibold">Set up elsewhere</h2>
      <ul className="-mx-2 mt-2">
        {rows.map(([href, I, t, s]) => (
          <li key={href}><Link href={href} className="flex items-center gap-3 rounded-[10px] px-2 py-2.5 hover:bg-[#f8f8f9]">
            <span className="grid size-9 place-items-center rounded-[10px] bg-[#fbf3e1] text-[#8a6a12]"><I weight="fill" className="size-4.5" aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{t}</span><span className="block truncate text-xs text-[#5f5f66]">{s}</span></span>
            <CaretRight className="size-4 text-[#8e8e95]" aria-hidden />
          </Link></li>
        ))}
      </ul>
    </section>
  );
}
