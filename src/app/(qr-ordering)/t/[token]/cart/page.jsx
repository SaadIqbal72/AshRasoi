'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, PaperPlaneTilt } from '@/global/components/icons';
import { Stepper } from '@/global/components/Stepper';
import { TablePage } from '@/qr-ordering/components/TableShell';
import { useTable } from '@/qr-ordering/components/TableProvider';
import { rupees } from '@/global/lib/format';

export default function TableCart() {
  const { cart, item, linePrice, optionNames, setQuantity, note, setNote, cartTotal, sendOrder, base, visit } = useTable();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const send = async () => {
    setBusy(true); setErr('');
    const e = await sendOrder();
    if (e) { setErr(e); setBusy(false); return; }
    router.push(`${base}/order?new=1`);
  };

  if (!cart.length) {
    return (
      <TablePage title="Your order" hideCart>
        <div className="py-20 text-center">
          <h1 className="font-display text-[1.75rem]">Nothing here yet</h1>
          <p className="mt-2 text-sm text-blush">Pick something from the menu, or ask Bell for ideas.</p>
          <Link href={`${base}/menu`} className="btn btn-gold mt-8">See the menu</Link>
        </div>
      </TablePage>
    );
  }
  return (
    <TablePage title="Your order" hideCart>
      <Link href={`${base}/menu`} className="link-caps mt-5"><ArrowLeft className="size-4" />Add more</Link>
      <div className="receipt mt-4 rounded-t-[4px] px-5 pb-6 pt-5">
        <div className="flex items-baseline justify-between"><h1 className="font-display text-[1.5rem]">Table {visit.table}</h1><span className="text-xs text-sub">{visit.branch}</span></div>
        <p className="text-xs text-sub">Check it, then send it to the kitchen.</p>
        <ul className="receipt-rule mt-4 divide-y divide-edge">
          {cart.map((l) => {
            const it = item(l.itemId);
            return (
              <li key={l.key} className="flex items-center gap-3 py-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it?.image ?? '/images/menu/karahi.jpg'} alt="" className="size-12 shrink-0 rounded-[4px] object-cover" />
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{it?.name ?? 'Dish'}</p>{optionNames(l) ? <p className="truncate text-xs text-sub">{optionNames(l)}</p> : null}<p className="text-xs font-semibold">{rupees(linePrice(l))}</p></div>
                <Stepper value={l.quantity} onChange={(q) => setQuantity(l.key, q)} label={it?.name ?? 'dish'} />
              </li>
            );
          })}
        </ul>
        <label className="mt-2 block">
          <span className="text-xs font-semibold">Note for the kitchen</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value.slice(0, 300))} rows={2} placeholder="Less chilli, no onion, one plate for a child" className="mt-1.5 w-full resize-none rounded-[2px] border border-edge bg-white/60 px-3 py-2.5 text-sm outline-none placeholder:text-sub/70 focus:border-ink" />
        </label>
        <div className="receipt-rule mt-4 flex items-baseline justify-between pt-4"><span className="text-sm">Total</span><span className="font-display text-[1.5rem]">{rupees(cartTotal)}</span></div>
        <p className="mt-1 text-xs text-sub">Pay at the end. Your waiter brings the bill.</p>
      </div>
      {err ? <p role="alert" className="mt-6 rounded-[4px] border border-live/60 bg-live/10 px-4 py-3 text-sm text-rose">{err}</p> : null}
      <button type="button" onClick={send} disabled={busy || visit.status === 'closed'} className="btn btn-gold mt-8 w-full"><PaperPlaneTilt weight="fill" className="size-4" />{busy ? 'Sending…' : `Send to kitchen  ${rupees(cartTotal)}`}</button>
    </TablePage>
  );
}
