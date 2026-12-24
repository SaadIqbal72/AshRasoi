'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { MagnifyingGlass } from '@/global/components/icons';

/** Search box that puts ?q= in the address, so the server filters. */
export function Search({ placeholder }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') ?? '');
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); const p = new URLSearchParams(sp); if (q.trim()) p.set('q', q.trim()); else p.delete('q'); p.delete('page'); router.push(`${path}?${p}`); }}
      className="hidden h-10 w-64 items-center gap-2 rounded-[8px] border border-[#e6e6e9] bg-[#f5f5f6] px-3 focus-within:border-[var(--color-base)] md:flex">
      <MagnifyingGlass className="size-4 text-[#8e8e95]" aria-hidden />
      <label className="sr-only" htmlFor="dash-search">Search</label>
      <input id="dash-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="w-full bg-transparent text-sm text-[#1f1f1f] outline-none placeholder:text-[#8e8e95]" />
    </form>
  );
}
