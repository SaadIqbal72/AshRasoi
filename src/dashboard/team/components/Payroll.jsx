'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Select } from '@/dashboard/components/Select';
import { createPortal } from 'react-dom';
import { ArrowCounterClockwise, CaretLeft, CaretRight, CheckCircle, Printer, Trash, Warning } from '@phosphor-icons/react';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { Modal, rs, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { roleName } from '@/dashboard/lib/roles';
import { pkDay } from '@/dashboard/lib/when';
import { payAction, payItemAction, payItemDeleteAction, setPayAction, unpayAction } from '@/dashboard/team/lib/actions';
import { ITEM, METHOD, PAY, addMonths, monthName } from '@/dashboard/team/lib/team';

const field = 'h-10 w-full rounded-[8px] border border-[#d5d5da] bg-white px-3 text-sm outline-none focus:border-[var(--color-base)]';
const labelCls = 'block text-xs font-semibold text-[#5f5f66]';
const sum = (items, kind) => items.filter((i) => i.kind === kind).reduce((x, i) => x + i.amount, 0);
/** How the base pay was worked out, in words. */
function baseLine(c) {
  if (c.payKind === 'monthly') return `${rs(c.rate)} a month`;
  if (c.payKind === 'daily') return `${rs(c.rate)} × ${c.days} ${c.days === 1 ? 'day' : 'days'}`;
  if (c.payKind === 'hourly') return `${rs(c.rate)} × ${c.hours} h`;
  return 'No pay set';
}

/** One row per person for the month. Open a row to set pay, add extras, pay, or see the payslip. */
export function Payroll({ d, month, thisMonth, restaurant }) {
  const { act, busy, toast } = useAct();
  const [open, setOpen] = useState(null);
  const href = (m) => `/dashboard/payroll?month=${m.slice(0, 7)}`;
  const person = open ? d.people.find((p) => p.userId === open) : null;
  return (
    <div className="space-y-4 p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-[10px] bg-white p-1 ring-1 ring-[#e6e6e9]">
          <Link href={href(addMonths(month, -1))} aria-label="Month before" className="grid size-8 place-items-center rounded-[8px] hover:bg-[#f5f5f6]"><CaretLeft className="size-4" /></Link>
          <span className="min-w-[130px] px-2 text-center text-sm font-semibold">{monthName(month)}</span>
          <Link href={href(addMonths(month, 1))} aria-label="Month after" className="grid size-8 place-items-center rounded-[8px] hover:bg-[#f5f5f6]"><CaretRight className="size-4" /></Link>
          {month !== thisMonth ? <Link href={href(thisMonth)} className="px-2 text-sm font-semibold text-[var(--color-base)] hover:underline">This month</Link> : null}
        </div>
        <p className="text-sm text-[#5f5f66]">{month === thisMonth ? 'This month is not over yet. Figures grow as people clock out.' : month > thisMonth ? 'This month has not started.' : 'Pay is worked out from finished clock times.'}</p>
      </div>

      <section aria-label={`Pay for ${monthName(month)}`} className="overflow-x-auto rounded-[14px] bg-white ring-1 ring-[#e6e6e9]">
        <table className="w-full min-w-[880px] text-left text-sm">
          <thead className="text-xs text-[#8e8e95]">
            <tr className="border-b border-[#efeff1]"><th className="px-4 py-3 font-semibold">Person</th><th className="px-3 font-semibold">Pay</th><th className="px-3 font-semibold">Worked</th><th className="px-3 text-right font-semibold">Base</th><th className="px-3 text-right font-semibold">Added</th><th className="px-3 text-right font-semibold">Taken off</th><th className="px-3 text-right font-semibold">To pay</th><th className="px-4 font-semibold">Paid</th></tr>
          </thead>
          <tbody>
            {d.people.map((p) => {
              const c = p.slip ?? p.calc;
              const off = c.leaveCut + c.deduction + c.advance;
              return (
                <tr key={p.userId} className="border-b border-[#f5f5f6] last:border-0 hover:bg-[#fafafa]">
                  <td className="px-4 py-3"><button type="button" onClick={() => setOpen(p.userId)} className="text-left"><span className="block font-semibold hover:underline">{p.name}</span><span className="text-xs text-[#8e8e95]">{roleName(p.role)}{p.branch ? `, ${p.branch}` : ''}</span></button></td>
                  <td className="px-3">{p.pay ? `${rs(p.pay.amount)} ${PAY[p.pay.kind]}` : <button type="button" onClick={() => setOpen(p.userId)} className="inline-flex items-center gap-1 font-semibold text-[#b82118] hover:underline"><Warning weight="fill" className="size-4" />Set pay</button>}</td>
                  <td className="px-3 text-[#5f5f66]">{c.days} {c.days === 1 ? 'day' : 'days'}, {c.hours} h{c.unpaidDays ? <span className="block text-xs text-[#855300]">{c.unpaidDays} unpaid leave</span> : null}</td>
                  <td className="px-3 text-right">{rs(c.base)}</td>
                  <td className="px-3 text-right text-[#1c7549]">{c.bonus ? `+ ${rs(c.bonus)}` : '—'}</td>
                  <td className="px-3 text-right text-[#b82118]">{off ? `− ${rs(off)}` : '—'}</td>
                  <td className="px-3 text-right font-display text-lg">{rs(c.net)}</td>
                  <td className="px-4">
                    {p.slip ? <button type="button" onClick={() => setOpen(p.userId)} className="inline-flex items-center gap-1 rounded-full bg-[#e3f4eb] px-2.5 py-1 text-xs font-semibold text-[#1c7549]"><CheckCircle weight="fill" className="size-3.5" />Paid {pkDay(p.slip.paidAt)}</button>
                      : <button type="button" onClick={() => setOpen(p.userId)} disabled={!p.pay || month > thisMonth} className={BTN.gold}>Pay</button>}
                  </td>
                </tr>
              );
            })}
            {!d.people.length ? <tr><td colSpan={8} className="p-8 text-center text-[#5f5f66]">Nobody here you can pay. Add people on Employees first.</td></tr> : null}
          </tbody>
        </table>
      </section>

      {person ? <PersonPay p={person} month={month} thisMonth={thisMonth} isOwner={d.isOwner} restaurant={restaurant} act={act} busy={busy} onClose={() => setOpen(null)} /> : null}
      {toast}
    </div>
  );
}

/** One person's month: their pay, the sum, extras, then pay or the payslip. */
function PersonPay({ p, month, thisMonth, isOwner, restaurant, act, busy, onClose }) {
  const c = p.calc;
  const [pay, setPay] = useState({ kind: p.pay?.kind ?? 'monthly', amount: p.pay?.amount ?? '' });
  const [item, setItem] = useState({ kind: 'bonus', amount: '', note: '' });
  const [err, setErr] = useState('');
  const go = async (key, fn, msg, after) => { setErr(''); const r = await act(key, fn, msg); if (!r?.ok) setErr(r?.error ?? ''); else after?.(); };
  if (p.slip) return <SlipView p={p} isOwner={isOwner} restaurant={restaurant} act={act} busy={busy} onClose={onClose} />;
  return (
    <Modal onClose={onClose} label={`Pay for ${p.name}`} wide>
      <div className="max-h-[90dvh] overflow-y-auto rounded-[16px] bg-white p-5">
        <h2 className="font-display text-2xl text-[var(--color-base)]">{p.name}</h2>
        <p className="text-sm text-[#5f5f66]">{roleName(p.role)}, {monthName(month)}</p>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <form onSubmit={(e) => { e.preventDefault(); go('pay-set', () => setPayAction(p.userId, pay.kind, pay.amount), 'Pay saved'); }} className="rounded-[12px] bg-[#fafafa] p-4 ring-1 ring-[#efeff1]">
              <h3 className="text-sm font-semibold">Their pay</h3>
              <div className="mt-2 grid grid-cols-[1fr_1fr_auto] items-end gap-2">
                <label className={labelCls}>Paid<Select value={pay.kind} onChange={(e) => setPay((x) => ({ ...x, kind: e.target.value }))} className={`${field} mt-1`}><option value="monthly">By the month</option><option value="daily">By the day</option><option value="hourly">By the hour</option></Select></label>
                <label className={labelCls}>Rupees<input required type="number" min={0} step="any" inputMode="decimal" value={pay.amount} onChange={(e) => setPay((x) => ({ ...x, amount: e.target.value }))} className={`${field} mt-1`} /></label>
                <button disabled={busy === 'pay-set'} className={BTN.dark}>Save</button>
              </div>
              <p className="mt-2 text-xs text-[#8e8e95]">Monthly pay loses a day’s pay for each unpaid leave day. Daily pay counts days with a clock-in. Hourly pay counts hours less breaks.</p>
            </form>

            <form onSubmit={(e) => { e.preventDefault(); go('item', () => payItemAction(p.userId, month, item.kind, item.amount, item.note), `${ITEM[item.kind]} added`, () => setItem({ kind: item.kind, amount: '', note: '' })); }} className="rounded-[12px] bg-[#fafafa] p-4 ring-1 ring-[#efeff1]">
              <h3 className="text-sm font-semibold">Add to this month</h3>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className={labelCls}>What<Select value={item.kind} onChange={(e) => setItem((x) => ({ ...x, kind: e.target.value }))} className={`${field} mt-1`}><option value="bonus">Bonus (added)</option><option value="deduction">Deduction (taken off)</option><option value="advance">Advance already given</option></Select></label>
                <label className={labelCls}>Rupees<input required type="number" min={1} step="any" inputMode="decimal" value={item.amount} onChange={(e) => setItem((x) => ({ ...x, amount: e.target.value }))} className={`${field} mt-1`} /></label>
                <label className={`${labelCls} col-span-2`}>Note<input maxLength={120} value={item.note} onChange={(e) => setItem((x) => ({ ...x, note: e.target.value }))} placeholder="Eid bonus, broken glass …" className={`${field} mt-1`} /></label>
              </div>
              <div className="mt-2 flex justify-end"><button disabled={busy === 'item'} className={BTN.line}>Add</button></div>
            </form>
          </div>

          <div className="rounded-[12px] p-4 ring-1 ring-[#e6e6e9]">
            <h3 className="text-sm font-semibold">This month so far</h3>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-[#5f5f66]">Worked</dt><dd>{c.days} {c.days === 1 ? 'day' : 'days'}, {c.hours} h</dd></div>
              <div className="flex justify-between"><dt className="text-[#5f5f66]">Base <span className="text-xs">({baseLine(c)})</span></dt><dd>{rs(c.base)}</dd></div>
              {c.leaveCut ? <div className="flex justify-between text-[#b82118]"><dt>Unpaid leave, {c.unpaidDays} {c.unpaidDays === 1 ? 'day' : 'days'}</dt><dd>− {rs(c.leaveCut)}</dd></div> : null}
            </dl>
            {p.items.length ? (
              <ul className="mt-2 space-y-1 border-t border-dashed border-[#d5d5da] pt-2 text-sm">
                {p.items.map((i) => (
                  <li key={i.id} className={`flex items-center gap-2 ${i.kind === 'bonus' ? 'text-[#1c7549]' : 'text-[#b82118]'}`}>
                    <span className="flex-1">{ITEM[i.kind]}{i.note ? <span className="text-xs text-[#8e8e95]">, {i.note}</span> : null}</span>
                    <span>{i.kind === 'bonus' ? '+' : '−'} {rs(i.amount)}</span>
                    <button type="button" disabled={!!busy} onClick={() => go(`del:${i.id}`, () => payItemDeleteAction(i.id), 'Removed')} aria-label={`Remove ${ITEM[i.kind].toLowerCase()} of ${rs(i.amount)}`} className="grid size-7 place-items-center rounded-[6px] text-[#8e8e95] hover:bg-[#fdecea] hover:text-[#b82118]"><Trash className="size-3.5" /></button>
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="mt-3 flex items-baseline justify-between border-t border-[#e6e6e9] pt-3"><span className="font-semibold">To pay</span><span className="font-display text-3xl">{rs(c.net)}</span></p>
            {sum(p.items, 'advance') ? <p className="text-xs text-[#8e8e95]">Advances already given are taken off.</p> : null}

            <h3 className="mt-5 text-sm font-semibold">Paid them? Mark it</h3>
            {month > thisMonth ? <p className="mt-1 text-sm text-[#5f5f66]">This month has not started.</p> : !c.payKind ? <p className="mt-1 text-sm text-[#b82118]">Set their pay first.</p> : (
              <>
                {month === thisMonth ? <p className="mt-1 text-xs text-[#855300]">The month is not over. Times after today will not be on this payslip.</p> : null}
                <div className="mt-2 flex flex-wrap gap-2">
                  {Object.entries(METHOD).map(([k, l]) => <button key={k} type="button" disabled={!!busy} onClick={() => { if (confirm(`Mark ${rs(c.net)} as paid to ${p.name} by ${l.toLowerCase()}?`)) go(`pay:${k}`, () => payAction(p.userId, month, k), `${p.name} paid. Payslip saved.`); }} className={k === 'cash' ? BTN.green : BTN.line}>{busy === `pay:${k}` ? 'Saving …' : l}</button>)}
                </div>
              </>
            )}
          </div>
        </div>
        {err ? <p role="alert" className="mt-4 rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
      </div>
    </Modal>
  );
}

/** The payslip as it was saved when they were paid. Print sends only the slip to the printer. */
function SlipView({ p, isOwner, restaurant, act, busy, onClose }) {
  const s = p.slip;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const undo = () => { if (confirm(`Undo the payment to ${p.name}? The payslip is deleted and the month can be changed again.`)) act('unpay', () => unpayAction(s.id), 'Payment undone'); };
  return (
    <Modal onClose={onClose} label={`Payslip for ${p.name}`}>
      <div className="rounded-[16px] bg-[#f5f5f6] p-5">
        <Slip s={s} restaurant={restaurant} />
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          {isOwner ? <button type="button" disabled={busy === 'unpay'} onClick={undo} className={`${BTN.red} mr-auto`}><ArrowCounterClockwise className="size-4" />Undo payment</button> : null}
          <button type="button" onClick={onClose} className={BTN.line}>Close</button>
          <button type="button" onClick={() => window.print()} className={BTN.dark}><Printer className="size-4" />Print</button>
        </div>
      </div>
      {mounted ? createPortal(<div className="payslip-print hidden"><Slip s={s} restaurant={restaurant} /></div>, document.body) : null}
      <style>{'@media print { body > *:not(.payslip-print) { display: none !important; } .payslip-print { display: block !important; padding: 24px; } }'}</style>
    </Modal>
  );
}

function Slip({ s, restaurant }) {
  const row = (label, v, tone = '') => <div className={`flex justify-between ${tone}`}><dt>{label}</dt><dd>{v}</dd></div>;
  return (
    <div className="mx-auto max-w-[420px] rounded-[10px] bg-white p-6 text-[#1f1f1f] shadow-sm">
      <div className="flex items-start justify-between border-b border-dashed border-[#d5d5da] pb-3">
        <div><p className="font-display text-xl">{restaurant}</p><p className="text-xs text-[#5f5f66]">Payslip for {monthName(s.month)}</p></div>
        <p className="text-right text-xs text-[#5f5f66]">No. {s.no}<br />{pkDay(s.paidAt)}</p>
      </div>
      <p className="mt-3 font-semibold">{s.name}</p>
      <p className="text-xs text-[#5f5f66]">{roleName(s.role)}, paid {PAY[s.payKind]}</p>
      <dl className="mt-3 space-y-1.5 text-sm">
        {row('Worked', `${s.days} ${s.days === 1 ? 'day' : 'days'}, ${s.hours} h`)}
        {row(`Base (${baseLine(s)})`, rs(s.base))}
        {s.leaveCut ? row(`Unpaid leave, ${s.unpaidDays} ${s.unpaidDays === 1 ? 'day' : 'days'}`, `− ${rs(s.leaveCut)}`) : null}
        {s.bonus ? row('Bonus', `+ ${rs(s.bonus)}`) : null}
        {s.deduction ? row('Deductions', `− ${rs(s.deduction)}`) : null}
        {s.advance ? row('Advance already given', `− ${rs(s.advance)}`) : null}
      </dl>
      <p className="mt-3 flex items-baseline justify-between border-t border-[#1f1f1f] pt-3"><span className="font-semibold">Paid</span><span className="font-display text-2xl">{rs(s.net)}</span></p>
      <p className="mt-1 text-xs text-[#5f5f66]">By {METHOD[s.method]?.toLowerCase()}{s.paidBy ? `, marked by ${s.paidBy}` : ''}</p>
      <div className="mt-8 grid grid-cols-2 gap-6 text-center text-[11px] text-[#8e8e95]"><span className="border-t border-[#d5d5da] pt-1">Signed for the restaurant</span><span className="border-t border-[#d5d5da] pt-1">Received by</span></div>
    </div>
  );
}
