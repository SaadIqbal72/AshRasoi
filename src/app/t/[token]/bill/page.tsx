'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle, CreditCard, Money, Receipt, Star } from '@phosphor-icons/react';
import { TablePage } from '@/components/table/TableShell';
import { useTable } from '@/components/table/TableProvider';
import { rupees } from '@/lib/format';
import { clock } from '@/lib/table/status';

export default function TableBill() {
  const { visit, askBill, base } = useTable();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const orders = visit.orders.filter((o) => o.status !== 'cancelled');
  const cooking = orders.some((o) => !['served', 'ready'].includes(o.status));
  const lines = new Map<string, { name: string; options: string; quantity: number; total: number }>();
  for (const o of orders) for (const i of o.items) {
    const k = `${i.name}|${i.options}`;
    const l = lines.get(k) ?? { name: i.name, options: i.options, quantity: 0, total: 0 };
    l.quantity += i.quantity; l.total += i.lineTotal; lines.set(k, l);
  }
  const ask = async () => { setBusy(true); setErr(''); const e = await askBill(); if (e) setErr(e); setBusy(false); };
  const asked = visit.status === 'bill_requested';
  const closed = visit.status === 'closed';

  return (
    <TablePage title="Bill">
      <div className="receipt mt-6 rounded-t-[4px] px-5 pb-7 pt-6">
        <div className="text-center"><p className="font-display text-[1.5rem]">{visit.restaurant}</p><p className="text-xs text-sub">{visit.branch}{visit.address ? `, ${visit.address}` : ''}</p></div>
        <div className="receipt-rule mt-4 flex justify-between pt-3 text-xs text-sub"><span>Table {visit.table}</span><span>Since {clock(visit.openedAt)}</span></div>
        {lines.size === 0 ? <p className="py-8 text-center text-sm text-sub">Nothing ordered yet.</p> : (
          <ul className="mt-3 space-y-2.5">
            {[...lines.values()].map((l) => (
              <li key={`${l.name}${l.options}`} className="flex gap-3 text-sm"><span className="w-7 shrink-0 font-semibold">{l.quantity}×</span><span className="flex-1">{l.name}{l.options ? <span className="block text-xs text-sub">{l.options}</span> : null}</span><span>{rupees(l.total)}</span></li>
            ))}
          </ul>
        )}
        <div className="receipt-rule mt-4 flex items-baseline justify-between pt-4"><span className="text-sm font-semibold">To pay</span><span className="font-display text-[1.75rem]">{rupees(visit.total)}</span></div>
        <p className="mt-1 text-xs text-sub">{orders.length} {orders.length === 1 ? 'order' : 'orders'} from this table</p>
        {closed || visit.paid ? <p className="mt-4 flex items-center justify-center gap-2 rounded-[2px] bg-green/15 py-2.5 text-sm font-semibold text-green-dark"><CheckCircle weight="fill" className="size-5" />Paid, thank you</p> : null}
      </div>

      {err ? <p role="alert" className="mt-6 rounded-[4px] border border-live/60 bg-live/10 px-4 py-3 text-sm text-rose">{err}</p> : null}
      {closed ? (
        <Link href={`${base}/rate`} className="btn btn-gold mt-9 w-full"><Star weight="fill" className="size-4" />Rate the food</Link>
      ) : asked ? (
        <div role="status" className="mt-9 rounded-[4px] border border-gold/60 bg-rail p-4">
          <p className="flex items-center gap-2 font-semibold"><Receipt weight="fill" className="size-5 text-gold" />Your waiter is bringing the bill</p>
          <p className="mt-1.5 text-sm text-blush">Pay with cash or card at the table. Want something more first? Just order, the bill waits.</p>
        </div>
      ) : (
        <>
          <button type="button" onClick={ask} disabled={busy || lines.size === 0} className="btn btn-gold mt-9 w-full"><Receipt weight="fill" className="size-4" />{busy ? 'Asking…' : 'Ask for the bill'}</button>
          {cooking ? <p className="mt-2 text-center text-xs text-blush">Some food is still on its way. You can ask now anyway.</p> : null}
        </>
      )}
      <p className="mt-6 flex items-center justify-center gap-5 text-xs text-mute"><span className="inline-flex items-center gap-1.5"><Money className="size-4" />Cash</span><span className="inline-flex items-center gap-1.5"><CreditCard className="size-4" />Card at the table</span></p>
    </TablePage>
  );
}
