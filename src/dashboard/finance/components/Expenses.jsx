'use client';
import { useEffect, useRef, useState } from 'react';
import { Broom, Camera, CheckCircle, Clock, Flame, House, Megaphone, Moped, Package, Plus, Receipt as ReceiptIcon, Trash, Wrench, X } from '@phosphor-icons/react';
import { createClient } from '@/global/lib/supabase/client';
import { Modal, rs, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { Select } from '@/dashboard/components/Select';
import { Switch, barRed } from '@/dashboard/ai/components/bits';
import { deleteExpenseAction, receiptLinkAction, receiptUploadAction, saveExpenseAction } from '@/dashboard/finance/lib/actions';
import { dayMonth, span } from '@/dashboard/finance/lib/dates';
import { CATEGORIES, PAID_FROM, categoryName } from '@/dashboard/finance/lib/options';
import { card } from '@/dashboard/finance/lib/styles';

const ICON = { utilities: Flame, food: Package, delivery: Moped, repairs: Wrench, marketing: Megaphone, rent: House, other: Broom };
const NEW = 'expense:new';

/** The red "Add expense" button in the top bar. It tells the screen below to open the form. */
export function AddExpenseButton({ disabled }) {
  return <button type="button" disabled={disabled} onClick={() => window.dispatchEvent(new Event(NEW))} className={`${barRed} disabled:opacity-50`}><Plus weight="bold" className="size-4" aria-hidden />Add expense</button>;
}

/** The list of the week's expenses. Click a row to change it. */
export function ExpenseTable({ data, canEdit }) {
  const [open, setOpen] = useState(null);
  const { act, busy, toast } = useAct();
  useEffect(() => {
    const o = () => setOpen({});
    window.addEventListener(NEW, o);
    return () => window.removeEventListener(NEW, o);
  }, []);
  const receipt = async (e) => {
    const r = await act(`r-${e.id}`, () => receiptLinkAction(e.id));
    if (r?.ok) window.open(r.data, '_blank', 'noopener');
  };
  return (
    <section aria-label="Expenses this week" className={`${card} overflow-x-auto p-3`}>
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]">{['Expense', 'Category', 'Date', 'Amount', 'Status', 'Receipt'].map((h, i) => <th key={h} className={`px-3 py-2.5 font-semibold ${i === 0 ? 'rounded-l-[8px]' : i === 5 ? 'rounded-r-[8px]' : ''}`}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-[#f0f0f2]">
          {data.list.length ? data.list.map((e) => {
            const I = ICON[e.category] ?? Broom;
            return (
              <tr key={e.id} className={canEdit ? 'cursor-pointer hover:bg-[#fafafa]' : ''} onClick={canEdit ? () => setOpen(e) : undefined}>
                <td className="px-3 py-3">
                  <span className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#fdecea] text-[#d92b20]"><I className="size-4" aria-hidden /></span>
                    {canEdit ? <button type="button" onClick={(ev) => { ev.stopPropagation(); setOpen(e); }} className="text-left hover:underline">{e.title}</button> : e.title}
                    {e.repeats ? <span className="rounded-full bg-[#f0f0f2] px-2 py-0.5 text-[11px] text-[#5f5f66]">Every week</span> : null}
                  </span>
                </td>
                <td className="px-3">{categoryName(e.category)}</td>
                <td className="px-3">{dayMonth(e.date)}</td>
                <td className="px-3 font-semibold">{rs(e.amount)}</td>
                <td className="px-3">{e.paid
                  ? <span className="inline-flex items-center gap-1 rounded-full bg-[#e3f4eb] px-2.5 py-1 text-xs font-semibold text-[#1c7549]"><CheckCircle className="size-3.5" aria-hidden />Paid</span>
                  : <span className="inline-flex items-center gap-1 rounded-full bg-[#fff1d1] px-2.5 py-1 text-xs font-semibold text-[#855300]"><Clock className="size-3.5" aria-hidden />Unpaid</span>}</td>
                <td className="px-3">
                  {e.receipt
                    ? <button type="button" disabled={busy === `r-${e.id}`} onClick={(ev) => { ev.stopPropagation(); receipt(e); }} aria-label={`Open the receipt for ${e.title}`} className="grid size-8 place-items-center rounded-[6px] text-[#1f1f1f] hover:bg-[#f0f0f2]"><ReceiptIcon className="size-5" /></button>
                    : <span className="grid size-8 place-items-center text-[#c9c9cf]" title="No receipt"><ReceiptIcon className="size-5" aria-label="No receipt" /></span>}
                </td>
              </tr>
            );
          }) : <tr><td colSpan={6} className="px-3 py-10 text-center text-[#5f5f66]">No expenses from {span(data.from, data.to)}.{canEdit ? ' Add the first one with Add expense.' : ''}</td></tr>}
        </tbody>
      </table>
      {open ? <ExpenseForm expense={open.id ? open : null} today={data.today} onClose={() => setOpen(null)} /> : null}
      {toast}
    </section>
  );
}

const field = 'h-12 w-full rounded-[10px] bg-white px-4 text-[15px] text-[#1f1f1f] outline-none ring-1 ring-[#d5d5da] focus:ring-2 focus:ring-[#1f1f1f]';
const lbl = 'mb-2 block text-sm font-medium text-[#1f1f1f]';
const commas = (v) => { const n = String(v ?? '').replace(/[^\d]/g, '').slice(0, 9); return n ? Number(n).toLocaleString('en-PK') : ''; };

/** Add or change one expense. Looks like the receipt popups elsewhere in the dashboard. */
function ExpenseForm({ expense, today, onClose }) {
  const [v, setV] = useState(() => ({
    title: expense?.title ?? '', amount: expense ? commas(Math.round(expense.amount)) : '', date: expense?.date ?? today,
    category: expense?.category ?? 'food', paidFrom: expense?.paidFrom ?? 'cash', repeats: !!expense?.repeats,
  }));
  const [file, setFile] = useState(null);
  const [dropReceipt, setDropReceipt] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = useRef(null);
  const { act, toast } = useAct();
  const set = (k) => (e) => setV((x) => ({ ...x, [k]: e.target.value }));
  const choose = (f) => {
    setErr('');
    if (!f) return;
    if (!/^(image\/(jpeg|png|webp|heic)|application\/pdf)$/.test(f.type)) return setErr('Use a JPG, PNG or PDF.');
    if (f.size > 10 * 1024 * 1024) return setErr('The file is bigger than 10 MB.');
    setFile(f); setDropReceipt(false);
  };
  const save = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    let receipt;
    if (file) {
      const u = await receiptUploadAction(file.type, file.size);
      if (!u.ok) { setBusy(false); return setErr(u.error); }
      const up = await createClient().storage.from('expense-receipts').uploadToSignedUrl(u.data.path, u.data.token, file, { contentType: file.type });
      if (up.error) { setBusy(false); return setErr('The receipt could not be uploaded. Please try again.'); }
      receipt = u.data.path;
    } else if (dropReceipt) receipt = '';
    const r = await act('save', () => saveExpenseAction(expense?.id ?? null, { ...v, receipt }), expense ? 'Expense saved' : 'Expense added');
    setBusy(false);
    if (r?.ok) onClose(); else setErr(r?.error ?? 'Something went wrong');
  };
  const remove = async () => {
    if (!window.confirm(`Remove ${expense.title}? This cannot be undone.`)) return;
    const r = await act('del', () => deleteExpenseAction(expense.id), 'Expense removed');
    if (r?.ok) onClose();
  };
  const inWeek = v.date && v.date >= weekOf(today)[0] && v.date <= weekOf(today)[1];
  return (
    <Modal onClose={onClose} label={expense ? 'Change expense' : 'Add expense'}>
      <form onSubmit={save} className="relative">
        <div className="flex items-center gap-4 rounded-t-[16px] bg-[var(--color-base)] px-7 pb-7 pt-6 text-cream">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-white text-[#d92b20]"><ReceiptIcon className="size-7" aria-hidden /></span>
          <span><span className="block text-2xl font-bold">{expense ? 'Change expense' : 'Add expense'}</span><span className="block text-sm text-blush">{inWeek ? 'It counts towards this week' : v.date ? `It counts towards the week of ${dayMonth(weekOf(v.date)[0])}` : 'Pick the date it was spent'}</span></span>
        </div>
        <div aria-hidden className="relative h-0 border-t-2 border-dashed border-[#d92b20]/60"><span className="absolute -left-3 -top-3 size-6 rounded-full bg-[#2a0509]/70" /><span className="absolute -right-3 -top-3 size-6 rounded-full bg-[#2a0509]/70" /></div>
        <div className="space-y-5 bg-white px-7 pb-6 pt-6">
          <label className="block"><span className={lbl}>What was it for?</span><input required minLength={2} maxLength={80} value={v.title} onChange={set('title')} placeholder="Fresh fish for the weekend" className={field} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className={lbl}>Amount</span>
              <span className={`${field} flex items-center gap-1 focus-within:ring-2 focus-within:ring-[#1f1f1f]`}><span className="text-[#5f5f66]">Rs</span><input required inputMode="numeric" value={v.amount} onChange={(e) => setV((x) => ({ ...x, amount: commas(e.target.value) }))} placeholder="16,400" className="h-full min-w-0 flex-1 bg-transparent outline-none" /></span>
            </label>
            <label className="block"><span className={lbl}>Date</span><input required type="date" max={today} value={v.date} onChange={set('date')} className={field} /></label>
            <label className="block"><span className={lbl}>Category</span><Select value={v.category} onChange={set('category')} className={field}>{CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></label>
            <label className="block"><span className={lbl}>Paid from</span><Select value={v.paidFrom} onChange={set('paidFrom')} className={field}>{PAID_FROM.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></label>
          </div>
          <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files?.[0]); }}
            className="flex flex-wrap items-center gap-4 rounded-[12px] border-2 border-dashed border-[#d5d5da] px-5 py-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-[10px] bg-[#fdecea] text-[#d92b20]"><Camera className="size-6" aria-hidden /></span>
            <span className="min-w-0 flex-1 text-sm">
              {file ? <><span className="block truncate font-medium">{file.name}</span><span className="block text-xs text-[#5f5f66]">{(file.size / 1024 / 1024).toFixed(1)} MB, saved with the expense</span></>
                : expense?.receipt && !dropReceipt ? <><span className="block font-medium">A receipt is saved</span><span className="block text-xs text-[#5f5f66]">Choose a file to replace it</span></>
                : <><span className="block font-medium">Take a photo of the receipt</span><span className="block text-xs text-[#5f5f66]">JPG, PNG or PDF, up to 10 MB</span></>}
            </span>
            {file || (expense?.receipt && !dropReceipt) ? <button type="button" onClick={() => { setFile(null); if (expense?.receipt) setDropReceipt(true); }} aria-label="Remove the receipt" className="grid size-9 place-items-center rounded-full text-[#5f5f66] hover:bg-[#f0f0f2]"><X className="size-4" /></button> : null}
            <button type="button" onClick={() => pick.current?.click()} className="h-10 rounded-[8px] px-4 text-sm font-semibold ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]">Choose file</button>
            <input ref={pick} type="file" accept="image/jpeg,image/png,image/webp,image/heic,application/pdf" capture="environment" className="sr-only" tabIndex={-1} onChange={(e) => choose(e.target.files?.[0])} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <span><span className="block text-sm font-medium">Repeats every week</span><span className="block text-xs text-[#5f5f66]">We add it for you each Saturday</span></span>
            <Switch on={v.repeats} onChange={(on) => setV((x) => ({ ...x, repeats: on }))} label="Repeats every week" />
          </div>
          {err ? <p role="alert" className="rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
          <div className="flex flex-wrap items-center justify-end gap-3">
            {expense ? <button type="button" onClick={remove} className="mr-auto inline-flex h-12 items-center gap-2 rounded-[10px] px-4 text-sm font-semibold text-[#b82118] hover:bg-[#fdecea]"><Trash className="size-4" aria-hidden />Remove</button> : null}
            <button type="button" onClick={onClose} className="h-12 rounded-[10px] px-5 text-[15px] font-semibold ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]">Cancel</button>
            <button type="submit" disabled={busy} className="h-12 rounded-[10px] bg-[#d92b20] px-5 text-[15px] font-semibold text-white hover:bg-[#b82118] disabled:opacity-60">{busy ? 'Saving…' : 'Save expense'}</button>
          </div>
        </div>
        <div aria-hidden className="h-3 bg-[linear-gradient(135deg,#fff_50%,transparent_50%),linear-gradient(225deg,#fff_50%,transparent_50%)] bg-[length:16px_12px] bg-repeat-x" />
      </form>
      {toast}
    </Modal>
  );
}

/** Sunday and Saturday of the week that holds a day. */
function weekOf(d) {
  const t = new Date(`${d}T12:00:00+05:00`), dow = t.getUTCDay();
  const a = new Date(t.getTime() - dow * 864e5), b = new Date(a.getTime() + 6 * 864e5);
  const f = (x) => x.toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
  return [f(a), f(b)];
}
