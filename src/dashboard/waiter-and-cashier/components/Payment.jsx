'use client';
import { useMemo, useState } from 'react';
import { ArrowCounterClockwise, Backspace, CaretRight, Check, CheckCircle, CreditCard, Envelope, Leaf, Money, Plus, Printer, Table, Wallet, WhatsappLogo } from '@/global/components/icons';
import { freeTableAction, takePaymentAction } from '@/dashboard/waiter-and-cashier/lib/actions';
import { BTN } from './OrderBits';
import { Modal, ReceiptPaper, rs } from './ui';

const METHODS = [['cash', 'Cash', Money], ['card', 'Card', CreditCard], ['wallet', 'Wallet', Wallet]];

/** "How are they paying?" Cash shows the change to give. Card and wallet are taken on the machine or phone. */
export function PaymentModal({ bill, onClose, onPaid }) {
  const [method, setMethod] = useState('cash');
  const [cash, setCash] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const total = Math.round(bill.total);
  const got = Number(cash || 0);
  const change = got - total;
  const quick = useMemo(() => [...new Set([Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000, Math.ceil(total / 5000) * 5000].filter((x) => x > total))].slice(0, 3), [total]);
  const key = (k) => setCash((c) => (k === 'del' ? c.slice(0, -1) : (c + k).replace(/^0+(?=\d)/, '').slice(0, 7)));
  const finish = async () => {
    setErr('');
    if (method === 'cash' && got < total) { setErr(`Cash is ${rs(total - got)} short`); return; }
    setBusy(true);
    const r = await takePaymentAction({ sessionId: bill.sessionId, orderId: bill.orderId, method, received: method === 'cash' ? got : null });
    setBusy(false);
    if (!r.ok) { setErr(r.error); return; }
    onPaid(r.data, method);
  };
  return (
    <Modal onClose={onClose} label="Take payment" wide>
      <div className="grid overflow-hidden rounded-[16px] bg-white md:grid-cols-[320px_1fr]">
        <div className="flex flex-col bg-[var(--color-base)] p-6 text-cream">
          <p className="text-xs text-blush">{bill.kicker}</p>
          <p className="font-display text-2xl">{bill.title}</p>
          <ul className="mt-5 space-y-2 text-sm">
            {bill.lines.slice(0, 9).map((l, i) => <li key={i} className="flex justify-between gap-3"><span className="truncate">{l.quantity} × {l.name}</span><span className="shrink-0">{rs(l.lineTotal)}</span></li>)}
            {bill.lines.length > 9 ? <li className="text-xs text-blush">+ {bill.lines.length - 9} more</li> : null}
          </ul>
          <div className="mt-auto pt-8">
            <p className="text-sm text-blush">Total to pay</p>
            <p className="font-display text-[2.5rem] leading-none">{rs(total)}</p>
            <p className="mt-1 text-xs text-blush">Tax included</p>
            {method === 'cash' ? <div className="mt-5 rounded-[12px] bg-cream p-4 text-[var(--color-base)]"><p className="text-xs">{change >= 0 ? 'Change to give' : 'Still to pay'}</p><p className={`font-display text-[1.75rem] leading-tight ${change >= 0 ? 'text-[#1c7549]' : 'text-[#b82118]'}`}>{rs(Math.abs(change))}</p></div> : null}
          </div>
        </div>
        <div className="p-6">
          <h2 className="font-display text-2xl text-[var(--color-base)]">How are they paying?</h2>
          <div role="radiogroup" aria-label="Payment method" className="mt-4 grid grid-cols-3 gap-2">
            {METHODS.map(([k, label, I]) => <button key={k} type="button" role="radio" aria-checked={method === k} onClick={() => setMethod(k)} className={`flex flex-col items-center gap-1.5 rounded-[10px] py-3 text-sm font-semibold ${method === k ? 'bg-[#fbf3e1] text-[var(--color-base)] ring-2 ring-gold' : 'ring-1 ring-[#e6e6e9] hover:ring-[#8e8e95]'}`}><I weight={method === k ? 'fill' : 'regular'} className="size-6" />{label}</button>)}
          </div>
          {method === 'cash' ? (
            <>
              <div className="mt-4 flex items-baseline justify-between rounded-[10px] bg-[#f5f5f6] px-4 py-3"><span className="text-sm text-[#5f5f66]">Cash received</span><span aria-live="polite" className="font-display text-[1.75rem]">{cash ? rs(got) : 'Rs 0'}</span></div>
              <div className="mt-3 grid grid-cols-4 gap-2">
                <button type="button" onClick={() => setCash(String(total))} className={`${BTN.line} h-10`}>Exact</button>
                {quick.map((q) => <button key={q} type="button" onClick={() => setCash(String(q))} className={`${BTN.line} h-10 ${got === q ? 'ring-2 ring-gold' : ''}`}>{q.toLocaleString('en-PK')}</button>)}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'].map((k) => <button key={k} type="button" onClick={() => key(k)} aria-label={k === 'del' ? 'Delete' : k} className="grid h-11 place-items-center rounded-[8px] bg-[#f5f5f6] text-lg font-semibold hover:bg-[#ececef] active:bg-[#e2e2e6]">{k === 'del' ? <Backspace className="size-5" /> : k}</button>)}
              </div>
            </>
          ) : <p className="mt-6 rounded-[10px] bg-[#f5f5f6] p-4 text-sm text-[#5f5f66]">{method === 'card' ? 'Take the card on the machine. When it says approved, press Finish payment.' : 'Ask the guest to pay in their wallet app (JazzCash or Easypaisa). When you see the payment, press Finish payment.'}</p>}
          {err ? <p role="alert" className="mt-3 rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
          <div className="mt-5 grid grid-cols-[1fr_2fr] gap-2">
            <button type="button" onClick={() => window.print()} className={`${BTN.line} h-11`}><Printer className="size-4" />Print bill</button>
            <button type="button" disabled={busy} onClick={finish} className={`${BTN.dark} h-11`}><Check weight="bold" className="size-4" />{busy ? 'One moment…' : 'Finish payment'}</button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/** After the payment: totals, how the guest wants the receipt, free the table, start a new order. */
export function PaymentDone({ payment, order, restaurant, branchLine, cashier, sessionId, onNew, onAgain, act }) {
  const [choice, setChoice] = useState('print');
  const [phone, setPhone] = useState(order.phone ?? '');
  const [freed, setFreed] = useState(!!payment.freed); // paying a table frees it by itself
  const [busy, setBusy] = useState(false);
  const text = `${restaurant}: order ${order.no}, ${rs(payment.paid)} paid by ${payment.method}. Thank you!`;
  const opts = [
    ['print', Printer, 'Print it', 'Front desk printer'],
    ['whatsapp', WhatsappLogo, 'Send on WhatsApp', phone || 'Add a number'],
    ['email', Envelope, 'Send by email', 'Opens your email app'],
    ['none', Leaf, 'No receipt', 'Saves paper, we keep a copy'],
  ];
  const send = () => {
    if (choice === 'print') window.print();
    if (choice === 'whatsapp' && phone) window.open(`https://wa.me/92${phone.replace(/\D/g, '').replace(/^(92|0)/, '')}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    if (choice === 'email') window.location.href = `mailto:?subject=${encodeURIComponent(`Receipt for order ${order.no}`)}&body=${encodeURIComponent(text)}`;
  };
  const free = async () => { setBusy(true); const r = await act('free', () => freeTableAction(sessionId), `Table ${order.table} is free`); setBusy(false); if (r?.ok) setFreed(true); };
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <section className="rounded-[16px] bg-white p-6 ring-1 ring-[#e6e6e9]">
        <div className="flex items-center gap-4"><span className="grid size-12 place-items-center rounded-full bg-[#1c7549] text-white"><Check weight="bold" className="size-6" /></span><div><h2 className="font-display text-[1.75rem] leading-tight text-[var(--color-base)]">Payment done</h2><p className="text-sm text-[#5f5f66]">{order.table ? `Table ${order.table}` : `Order ${order.no}`} paid by {payment.method} at {new Date(payment.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })}</p></div></div>
        <dl className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-[10px] bg-[#f5f5f6] p-4"><dt className="text-sm text-[#5f5f66]">Paid</dt><dd className="font-display text-2xl">{rs(payment.paid)}</dd></div>
          <div className="rounded-[10px] bg-[#f5f5f6] p-4"><dt className="text-sm text-[#5f5f66]">Received</dt><dd className="font-display text-2xl">{rs(payment.received)}</dd></div>
          <div className="rounded-[10px] bg-[#e3f4eb] p-4"><dt className="text-sm text-[#1c7549]">Give back</dt><dd className="font-display text-2xl text-[#1c7549]">{rs(payment.change)}</dd></div>
        </dl>
        <h3 className="mt-6 font-semibold">How does the guest want the receipt?</h3>
        <div role="radiogroup" className="mt-3 space-y-2">
          {opts.map(([k, I, a, b]) => (
            <button key={k} type="button" role="radio" aria-checked={choice === k} onClick={() => setChoice(k)} className={`flex w-full items-center gap-3 rounded-[10px] px-4 py-3 text-left ${choice === k ? 'bg-[#fbf3e1] ring-2 ring-gold' : 'ring-1 ring-[#e6e6e9] hover:ring-[#8e8e95]'}`}>
              <I className="size-5 text-[var(--color-base)]" /><span className="flex-1"><span className="block text-sm font-semibold">{a}</span><span className="block text-xs text-[#5f5f66]">{b}</span></span>{choice === k ? <CheckCircle weight="fill" className="size-5 text-gold" /> : <CaretRight className="size-4 text-[#8e8e95]" />}
            </button>
          ))}
        </div>
        {choice === 'whatsapp' ? <label className="mt-3 block text-sm">Guest phone<input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="0300 555 0164" className="mt-1 h-10 w-full rounded-[8px] border border-[#d5d5da] px-3" /></label> : null}
        {choice !== 'none' ? <button type="button" onClick={send} className={`${BTN.gold} mt-3`}>{choice === 'print' ? 'Print now' : 'Send now'}</button> : null}
        {sessionId && order.table ? (
          <div className="mt-6 flex items-center gap-3 rounded-[10px] bg-[#f5f5f6] p-4">
            <Table className="size-6 text-[var(--color-base)]" /><div className="flex-1"><p className="text-sm font-semibold">{freed ? `Table ${order.table} is free` : `Table ${order.table} is ready to clear`}</p><p className="text-xs text-[#5f5f66]">{freed ? 'The guest is off the table and the live floor shows it free.' : 'Mark it free once the guests leave.'}</p></div>
            {!freed ? <button type="button" disabled={busy} onClick={free} className={BTN.line}>Mark free</button> : <CheckCircle weight="fill" className="size-6 text-[#1c7549]" />}
          </div>
        ) : null}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {onAgain ? <button type="button" onClick={onAgain} className={`${BTN.line} h-11`}><ArrowCounterClockwise className="size-4" />Back to the order</button> : <span />}
          <button type="button" onClick={onNew} className={`${BTN.dark} h-11`}><Plus weight="bold" className="size-4" />New order</button>
        </div>
      </section>
      <aside className="print-receipt rounded-[16px] bg-[#ececef] p-5"><ReceiptPaper restaurant={restaurant} branchLine={branchLine} order={order} payment={payment} staffLabel="Cashier" staff={cashier} /></aside>
    </div>
  );
}
