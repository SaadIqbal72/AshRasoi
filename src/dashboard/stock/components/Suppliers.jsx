'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AddressBook, Phone, PencilSimple, Plus, ShoppingCart, WhatsappLogo } from '@/global/components/icons';
import { rs } from '@/dashboard/waiter-and-cashier/components/ui';
import { barRed } from '@/dashboard/ai/components/bits';
import { btnSoft, card, th } from '@/dashboard/stock/lib/styles';
import { SearchBox } from './kit';
import { SupplierSheet } from './Purchasing';

const NEW = 'suppliers:new';
const waNumber = (p) => { const d = String(p ?? '').replace(/\D/g, ''); return d.startsWith('0') ? `92${d.slice(1)}` : d; };
const dayOf = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' }) : null);

export function AddSupplierButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(NEW))} className={barRed}><Plus weight="bold" className="size-4" aria-hidden />Add supplier</button>;
}

/** Everyone the branch buys from: what they supply, what is low, open orders and money spent this month. */
export function SupplierBoard({ data, canBuy }) {
  const [q, setQ] = useState('');
  const [sup, setSup] = useState(null);
  useEffect(() => {
    const o = () => setSup({});
    window.addEventListener(NEW, o);
    return () => window.removeEventListener(NEW, o);
  }, []);
  const rows = useMemo(() => data.suppliers.map((s) => {
    const items = data.stock.filter((i) => i.supplierId === s.id);
    const orders = data.orders.filter((o) => o.supplierId === s.id && o.status !== 'cancelled');
    const last = orders.map((o) => o.receivedAt ?? o.orderedAt ?? o.createdAt).filter(Boolean).sort().at(-1);
    return { ...s, list: items, low: items.filter((i) => i.par > 0 && i.onHand <= i.par), last };
  }), [data]);
  const t = q.trim().toLowerCase();
  const shown = rows.filter((s) => !t || [s.name, s.contact, s.phone, ...s.list.map((i) => i.name)].some((x) => String(x ?? '').toLowerCase().includes(t)));

  return (
    <section aria-labelledby="sup" className={`${card} p-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="sup" className="text-lg font-semibold">Suppliers</h2>
        <SearchBox value={q} onChange={setQ} placeholder="Supplier or item" label="Find a supplier" />
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead><tr className="bg-[#fdecea] text-left">{['Supplier', 'Supplies', 'Open orders', 'This month', 'Last order', ''].map((h, i, a) => <th key={h || i} className={`${th} ${i === 0 ? 'rounded-l-[8px]' : ''} ${i === a.length - 1 ? 'rounded-r-[8px]' : ''} ${h === 'This month' ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-[#f0f0f2]">
            {shown.map((s) => (
              <tr key={s.id} className="align-top">
                <td className="px-3 py-3">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fbf3e1] text-sm font-bold text-[#8a6a12]">{s.name.split(' ').slice(0, 2).map((x) => x[0]).join('').toUpperCase()}</span>
                    <span className="min-w-0">
                      <span className="block font-semibold">{s.name}</span>
                      <span className="block text-xs text-[#5f5f66]">{[s.contact, s.phone].filter(Boolean).join(' · ') || 'No contact yet'}</span>
                      {s.note ? <span className="mt-0.5 block max-w-64 text-xs text-[#8e8e95]">{s.note}</span> : null}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-3">
                  {s.list.length ? <span className="block max-w-72 text-[#3a3a3e]">{s.list.slice(0, 4).map((i) => i.name).join(' · ')}{s.list.length > 4 ? ` and ${s.list.length - 4} more` : ''}</span> : <span className="text-[#8e8e95]">No items linked</span>}
                  {s.low.length ? <span className="mt-1 inline-block rounded-full bg-[#fdecea] px-2 py-0.5 text-[11px] font-semibold text-[#b82118]">{s.low.length} running low</span> : null}
                </td>
                <td className="px-3 py-3">{s.open ? <span className="font-semibold">{s.open}</span> : <span className="text-[#8e8e95]">None</span>}</td>
                <td className="px-3 py-3 text-right font-semibold">{s.spent ? rs(s.spent) : <span className="font-normal text-[#8e8e95]">—</span>}</td>
                <td className="px-3 py-3 text-[#5f5f66]">{dayOf(s.last) ?? 'Never'}</td>
                <td className="px-3 py-3">
                  <span className="flex justify-end gap-1">
                    {s.phone ? <a href={`tel:${s.phone}`} aria-label={`Call ${s.name}`} className="grid size-9 place-items-center rounded-full text-[#5f5f66] hover:bg-[#f0f0f2]"><Phone className="size-4" /></a> : null}
                    {s.phone ? <a href={`https://wa.me/${waNumber(s.phone)}`} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${s.name}`} className="grid size-9 place-items-center rounded-full text-[#1c7549] hover:bg-[#e3f4eb]"><WhatsappLogo weight="fill" className="size-4" /></a> : null}
                    {canBuy ? <Link href={`/dashboard/purchasing?supplier=${s.id}`} className={btnSoft}><ShoppingCart className="size-4" aria-hidden />Order</Link> : null}
                    {canBuy ? <button type="button" onClick={() => setSup(s)} aria-label={`Change ${s.name}`} className="grid size-9 place-items-center rounded-full text-[#5f5f66] hover:bg-[#f0f0f2]"><PencilSimple className="size-4" /></button> : null}
                  </span>
                </td>
              </tr>
            ))}
            {!shown.length ? (
              <tr><td colSpan={6} className="px-3 py-12 text-center text-[#5f5f66]">
                {rows.length ? 'No supplier matches.' : <span className="inline-flex flex-col items-center gap-2"><AddressBook className="size-8 text-[#8e8e95]" aria-hidden />No suppliers yet. Add the people you buy meat, vegetables and dry goods from.</span>}
              </td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {sup ? <SupplierSheet supplier={sup.id ? sup : null} onClose={() => setSup(null)} /> : null}
    </section>
  );
}
