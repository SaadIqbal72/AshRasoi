'use client';
import { useState } from 'react';
import { PencilSimple } from '@/global/components/icons';
import { Dish, rs, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { setCostAction } from '@/dashboard/finance/lib/actions';
import { card } from '@/dashboard/finance/lib/styles';

/** Margin is what is left of the price after what one plate costs to make. */
export const margin = (d) => (d.cost != null && d.sales > 0 ? Math.round((1 - (d.cost * d.sold) / d.sales) * 100) : null);

export function ProductTable({ dishes, canEdit }) {
  const top = Math.max(1, ...dishes.map((d) => d.sales));
  const total = dishes.reduce((s, d) => s + d.sales, 0);
  const [edit, setEdit] = useState(null);
  const [val, setVal] = useState('');
  const { act, busy, toast } = useAct();
  const open = (d) => { setEdit(d.id); setVal(d.cost == null ? '' : String(Math.round(d.cost))); };
  const save = async (d) => { const r = await act(d.id, () => setCostAction(d.id, val), val.trim() ? `Cost saved for ${d.name}` : `Cost removed for ${d.name}`); if (r?.ok) setEdit(null); };
  return (
    <section aria-label="Each dish" className={`${card} overflow-x-auto p-3`}>
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]">{['Dish', 'Sold', 'Sales', 'Margin', 'Share of sales'].map((h, i) => <th key={h} className={`px-3 py-2.5 font-semibold ${i === 0 ? 'rounded-l-[8px]' : i === 4 ? 'w-[28%] rounded-r-[8px]' : ''}`}>{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-[#f0f0f2]">
          {dishes.length ? dishes.map((d) => {
            const m = margin(d);
            return (
              <tr key={d.id}>
                <td className="px-3 py-3"><span className="flex items-center gap-3"><Dish src={d.image} size={40} />{d.name}</span></td>
                <td className="px-3">{d.sold.toLocaleString('en-PK')}</td>
                <td className="px-3 font-semibold">{rs(d.sales)}</td>
                <td className="px-3">
                  {edit === d.id ? (
                    <form onSubmit={(e) => { e.preventDefault(); save(d); }} className="flex items-center gap-2">
                      <label className="flex h-9 items-center gap-1 rounded-[8px] px-2 ring-1 ring-[#d5d5da] focus-within:ring-2 focus-within:ring-[#1f1f1f]">
                        <span className="text-xs text-[#5f5f66]">Rs</span>
                        <input autoFocus inputMode="numeric" value={val} onChange={(e) => setVal(e.target.value.replace(/[^\d.]/g, '').slice(0, 9))} aria-label={`What one ${d.name} costs to make`} placeholder="Cost" className="w-16 bg-transparent outline-none" />
                      </label>
                      <button type="submit" disabled={busy === d.id} className="h-9 rounded-[8px] bg-[#d92b20] px-3 text-xs font-semibold text-white">Save</button>
                      <button type="button" onClick={() => setEdit(null)} className="h-9 px-1 text-xs text-[#5f5f66]">Cancel</button>
                    </form>
                  ) : canEdit ? (
                    <button type="button" onClick={() => open(d)} className="group inline-flex items-center gap-1.5 rounded-[6px] px-1 py-0.5 hover:bg-[#f5f5f6]" aria-label={m == null ? `Add what one ${d.name} costs to make` : `Margin ${m}%. Change the cost of ${d.name}`}>
                      {m == null ? <span className="text-xs font-semibold text-[#b82118]">Add cost</span> : `${m}%`}
                      <PencilSimple className="size-3.5 text-[#8e8e95] opacity-0 group-hover:opacity-100" aria-hidden />
                    </button>
                  ) : m == null ? '—' : `${m}%`}
                </td>
                <td className="px-3"><span className="flex items-center gap-3"><span className="h-2 flex-1 rounded-full bg-[#f0f0f2]"><span className="chart-x block h-full rounded-full bg-[#d92b20]" style={{ width: `${Math.max(2, (d.sales / top) * 100)}%` }} /></span><span className="w-9 text-right text-xs text-[#5f5f66]">{total ? `${Math.round((d.sales / total) * 100)}%` : ''}</span></span></td>
              </tr>
            );
          }) : <tr><td colSpan={5} className="px-3 py-10 text-center text-[#5f5f66]">No dishes sold in this time yet.</td></tr>}
        </tbody>
      </table>
      <p className="px-3 pb-1 pt-3 text-xs text-[#8e8e95]">Click a margin to type what one plate costs to make. Guests never see costs.</p>
      {toast}
    </section>
  );
}
