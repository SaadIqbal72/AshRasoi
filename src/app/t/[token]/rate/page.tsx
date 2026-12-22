'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CheckCircle, Star } from '@phosphor-icons/react';
import { TablePage } from '@/components/table/TableShell';
import { useTable } from '@/components/table/TableProvider';

export default function TableRate() {
  const { visit, rate, base } = useTable();
  const served = visit.orders.filter((o) => o.status === 'served').flatMap((o) => o.items);
  const [stars, setStars] = useState<Record<string, number>>(() => Object.fromEntries(served.filter((i) => i.stars).map((i) => [i.id, i.stars!])));
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const open = served.filter((i) => !i.stars);
  const send = async () => {
    setBusy(true); setErr('');
    const e = await rate(Object.entries(stars).filter(([id]) => open.some((i) => i.id === id)).map(([orderItemId, s]) => ({ orderItemId, stars: s })), comment.trim());
    if (e) setErr(e); else setDone(true);
    setBusy(false);
  };

  if (done || (served.length > 0 && open.length === 0)) {
    return (
      <TablePage title="Rate the food">
        <div className="py-20 text-center"><CheckCircle weight="fill" className="mx-auto size-14 text-gold" /><h1 className="mt-4 font-display text-[1.75rem]">Thank you</h1><p className="mt-2 text-sm text-blush">The kitchen reads every rating. See you again soon.</p><Link href={`${base}/menu`} className="btn btn-outline mt-8">Back to the menu</Link></div>
      </TablePage>
    );
  }
  if (!served.length) {
    return (
      <TablePage title="Rate the food"><div className="py-20 text-center"><h1 className="font-display text-[1.75rem]">Nothing to rate yet</h1><p className="mt-2 text-sm text-blush">Once your food is on the table, tell us how it was.</p></div></TablePage>
    );
  }
  return (
    <TablePage title="Rate the food">
      <h1 className="mt-6 font-display text-[1.75rem]">How was the food?</h1>
      <p className="mt-1 text-sm text-blush">Tap the stars for each dish.</p>
      <ul className="mt-5 divide-y divide-line rounded-[4px] border border-line">
        {open.map((i) => (
          <li key={i.id} className="flex items-center gap-3 p-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.image ?? '/images/menu/karahi.jpg'} alt="" className="size-12 rounded-[4px] object-cover" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{i.name}</span>
            <span role="radiogroup" aria-label={`Stars for ${i.name}`} className="flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" role="radio" aria-checked={stars[i.id] === n} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} onClick={() => setStars((s) => ({ ...s, [i.id]: n }))} className="grid size-9 place-items-center">
                  <Star weight={(stars[i.id] ?? 0) >= n ? 'fill' : 'regular'} className={`size-6 ${(stars[i.id] ?? 0) >= n ? 'text-gold' : 'text-mute'}`} />
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <label className="mt-5 block"><span className="text-sm font-semibold">Anything to tell the chef?</span>
        <textarea value={comment} onChange={(e) => setComment(e.target.value.slice(0, 300))} rows={3} placeholder="The naan was perfect, the karahi a bit salty" className="mt-2 w-full resize-none rounded-[4px] border border-line bg-rail px-3.5 py-3 text-sm outline-none placeholder:text-mute focus:border-gold" />
      </label>
      {err ? <p role="alert" className="mt-4 text-sm text-rose">{err}</p> : null}
      <button type="button" onClick={send} disabled={busy || Object.keys(stars).length === 0} className="btn btn-gold mt-6 w-full">{busy ? 'Sending…' : 'Send rating'}</button>
    </TablePage>
  );
}
