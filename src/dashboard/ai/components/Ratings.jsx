'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarBlank, CaretDown, Download, Star } from '@/global/components/icons';
import { suggestAction } from '@/dashboard/ai/lib/actions';
import { DAYS, TABS } from '@/dashboard/ai/lib/options';
import { Dish, useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { BellFace, Switch, barGhost, card, initials } from './bits';

const rs = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;
const bar = (a) => (a >= 4.4 ? 'bg-[#1c7549]' : a >= 4.2 ? 'bg-[#f0803c]' : 'bg-[#d92b20]');

export function RatingButtons({ days, dishes }) {
  const [open, setOpen] = useState(false);
  const csv = () => {
    const rows = [['Dish', 'Price', 'Rating', 'Ratings', 'What guests say', 'Bell suggests it'], ...dishes.map((d) => [d.name, d.price, d.avg ?? '', d.count, d.say ?? '', d.suggests ? 'Yes' : 'No'])];
    const blob = new Blob([rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `meal-ratings-${days}-days.csv` });
    a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <>
      <div className="relative">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={barGhost}><CalendarBlank className="size-4" />Last {days} days<CaretDown className="size-3.5" /></button>
        {open ? (
          <ul className="absolute right-0 z-30 mt-1 w-40 rounded-[8px] bg-white p-1 text-sm text-[#1f1f1f] shadow-lg ring-1 ring-[#e6e6e9]">
            {DAYS.map((d) => <li key={d}><Link href={`/dashboard/ai/ratings?days=${d}`} onClick={() => setOpen(false)} className={`block rounded-[6px] px-3 py-2 hover:bg-[#f5f5f6] ${d === days ? 'font-semibold text-[#b82118]' : ''}`}>Last {d} days</Link></li>)}
          </ul>
        ) : null}
      </div>
      <button type="button" onClick={csv} className={barGhost}><Download className="size-4" />Export</button>
    </>
  );
}

export function DishTable({ dishes, tab, days, canEdit }) {
  const [on, setOn] = useState(() => Object.fromEntries(dishes.map((d) => [d.id, d.suggests])));
  const { act, toast } = useAct();
  const rated = dishes.filter((d) => d.avg != null);
  const list = tab === 'work' ? rated.filter((d) => d.avg < 4.3).sort((a, b) => a.avg - b.avg) : tab === 'new' ? dishes.filter((d) => d.count < 20) : rated;
  const counts = { best: rated.length, work: rated.filter((d) => d.avg < 4.3).length, new: dishes.filter((d) => d.count < 20).length };
  const flip = async (d, v) => { setOn((s) => ({ ...s, [d.id]: v })); const r = await act(d.id, () => suggestAction(d.id, v), v ? `Bell suggests ${d.name} again` : `Bell stops suggesting ${d.name}`); if (!r?.ok) setOn((s) => ({ ...s, [d.id]: !v })); };
  return (
    <section aria-labelledby="dishes" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="dishes" className="text-lg font-semibold">Dishes</h2>
        <nav aria-label="Show dishes" className="inline-flex gap-1 rounded-full bg-white p-1.5 ring-1 ring-[#e6e6e9]">
          {TABS.map(([id, label]) => (
            <Link key={id} href={`/dashboard/ai/ratings?${new URLSearchParams({ ...(id !== 'best' ? { tab: id } : {}), ...(days !== 30 ? { days: String(days) } : {}) })}`} aria-current={tab === id ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${tab === id ? 'bg-[#fdecea] font-semibold text-[#b82118]' : 'text-[#3a3a3e] hover:bg-[#f5f5f6]'}`}>
              {id === 'best' ? <Star className="size-4" aria-hidden /> : null}{label}{tab === id ? <span className="grid min-w-6 place-items-center rounded-full bg-[#d92b20] px-1.5 text-xs font-bold text-white">{counts[id]}</span> : null}
            </Link>
          ))}
        </nav>
      </div>
      <div className={`${card} overflow-x-auto p-3`}>
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]"><th className="rounded-l-[8px] px-3 py-2.5 font-semibold">Dish</th><th className="px-3 font-semibold">Rating</th><th className="px-3 font-semibold">Ratings</th><th className="px-3 font-semibold">What guests say</th><th className="rounded-r-[8px] px-3 font-semibold">Bell suggests it</th></tr></thead>
          <tbody className="divide-y divide-[#f0f0f2]">
            {list.length ? list.map((d) => (
              <tr key={d.id}>
                <td className="px-3 py-3"><span className="flex items-center gap-3"><Dish src={d.image} size={40} /><span><span className="block">{d.name}</span><span className="block text-xs text-[#5f5f66]">{rs(d.price)}</span></span></span></td>
                <td className="px-3">{d.avg == null ? <span className="text-[#8e8e95]">No ratings</span> : <span className="flex items-center gap-3"><span className="w-7 font-semibold">{d.avg.toFixed(1)}</span><span className="h-1.5 w-28 overflow-hidden rounded-full bg-[#f0f0f2]"><span className={`chart-x block h-full rounded-full ${bar(d.avg)}`} style={{ width: `${(d.avg / 5) * 100}%` }} /></span></span>}</td>
                <td className="px-3">{d.count}</td>
                <td className="px-3 text-[#3a3a3e]">{d.say ?? '—'}</td>
                <td className="px-3"><Switch on={on[d.id]} onChange={(v) => flip(d, v)} label={`Bell suggests ${d.name}`} disabled={!canEdit} /></td>
              </tr>
            )) : <tr><td colSpan={5} className="px-3 py-8 text-center text-[#5f5f66]">{tab === 'work' ? 'No dish is below 4.3. Well done.' : 'No dishes here yet.'}</td></tr>}
          </tbody>
        </table>
      </div>
      {toast}
    </section>
  );
}

export function HowBellSays({ dishes }) {
  const top = dishes.filter((d) => d.suggests && d.available !== false && d.avg != null).sort((a, b) => b.avg - a.avg || b.count - a.count)[0];
  return (
    <section aria-labelledby="says" className={`${card} p-5`}>
      <h2 id="says" className="text-lg font-semibold">How Bell says it</h2>
      <div className="mt-4 space-y-3 rounded-[10px] bg-[#f5f5f6] p-4 text-sm">
        <p className="ml-auto w-fit rounded-[10px] bg-[#d92b20] px-3 py-2 text-white">What should we try?</p>
        <p className="flex items-end gap-2"><BellFace size={28} /><span className="rounded-[10px] bg-white px-3 py-2 ring-1 ring-[#e6e6e9]">{top ? `Most guests love the ${top.name.toLowerCase()}. It has ${top.avg.toFixed(1)} from ${top.count} people.` : 'I will tell guests once a few dishes have ratings.'}</span></p>
      </div>
      <p className="mt-3 text-xs text-[#5f5f66]">Bell only suggests dishes that are in stock.</p>
    </section>
  );
}

export function LatestComments({ comments }) {
  return (
    <section aria-labelledby="comments" className={`${card} p-5`}>
      <h2 id="comments" className="text-lg font-semibold">Latest comments</h2>
      {comments.length ? (
        <ul className="mt-3 divide-y divide-[#f0f0f2]">
          {comments.map((c, i) => (
            <li key={i} className="flex items-center gap-3 py-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fdecea] text-sm font-semibold text-[#b82118]">{initials(c.name)}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{c.name}</span><span className="block truncate text-sm text-[#3a3a3e]">{c.text}</span></span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold"><Star className="size-4 text-[#8a6a12]" aria-hidden />{c.stars}</span>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-sm text-[#5f5f66]">No comments yet. Bell asks guests 2 hours after they pay.</p>}
    </section>
  );
}
