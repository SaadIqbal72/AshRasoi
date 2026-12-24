'use client';
import { CheckCircle } from '@/global/components/icons';
import { Dish, useLiveRefresh } from '@/dashboard/waiter-and-cashier/components/ui';

const CHIP = { cooking: 'bg-[#fff1d1] text-[#855300]', new: 'bg-[#fdecea] text-[#b82118]', accepted: 'bg-[#f0f0f2] text-[#3a3a3e]' };

/** "All day" list: each dish once, with how many to cook and for which tickets. Biggest batch first. */
export function DishTotals({ totals }) {
  useLiveRefresh(10000);
  const max = totals[0]?.qty || 1;
  return (
    <section aria-labelledby="cook" className="min-w-0 self-start rounded-[16px] bg-white p-5 ring-1 ring-[#e6e6e9]">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="cook" className="font-display text-xl text-[var(--color-base)]">To cook right now</h2>
        <p className="text-sm text-[#5f5f66]">Every ticket not ready yet, biggest batch first</p>
      </div>
      <ul className="mt-3 flex flex-wrap gap-3 text-xs text-[#5f5f66]">
        {[['cooking', 'Cooking'], ['accepted', 'To start'], ['new', 'Not accepted yet']].map(([k, l]) => <li key={k} className="flex items-center gap-1.5"><span className={`size-3 rounded-[3px] ${CHIP[k]}`} />{l}</li>)}
      </ul>
      {totals.length ? (
        <ul className="mt-2 divide-y divide-[#f0f0f2]">
          {totals.map((d) => (
            <li key={d.name} className="flex gap-4 py-3.5">
              <span className="grid w-14 shrink-0 content-center justify-items-center rounded-[10px] bg-[var(--color-base)] py-2 text-cream">
                <span className="font-display text-2xl leading-none">{d.qty}</span>
                <span className="text-[10px] text-blush">to cook</span>
              </span>
              <Dish src={d.image} size={52} />
              <div className="min-w-0 flex-1">
                <p className="flex items-baseline justify-between gap-2"><span className="truncate font-semibold">{d.name}</span><span className="shrink-0 text-xs text-[#5f5f66]">{d.cooking} cooking, {d.waiting} to start</span></p>
                <span aria-hidden className="mt-1.5 block h-1.5 rounded-full bg-[#f0f0f2]"><span className="chart-x block h-full rounded-full bg-gold" style={{ width: `${(d.qty / max) * 100}%` }} /></span>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {d.tickets.map((t, k) => (
                    <li key={`${t.orderId}-${k}`} className={`rounded-full px-2.5 py-1 text-xs font-medium ${CHIP[t.status] ?? CHIP.accepted}`}>
                      <strong>{t.qty}×</strong> {t.table ? `T${t.table}` : `#${t.no}`}{t.options ? <span className="opacity-80">, {t.options}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 flex items-center gap-2 rounded-[12px] bg-[#f5f5f6] p-6 text-sm text-[#5f5f66]"><CheckCircle weight="fill" className="size-5 text-[#1c7549]" />Nothing to cook right now.</p>}
    </section>
  );
}
