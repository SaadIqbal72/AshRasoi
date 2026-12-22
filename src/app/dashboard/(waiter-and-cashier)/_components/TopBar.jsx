import Link from 'next/link';
import { Plus } from '@phosphor-icons/react/dist/ssr';
import { Search } from './Search';

/** Page header: title, one line under it, search, New order, and who is signed in. */
export function TopBar({ title, sub, search, who, children }) {
  const initials = String(who ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  return (
    <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-[#e6e6e9] bg-white/95 px-5 py-3 pl-16 backdrop-blur lg:pl-6">
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-[1.625rem] leading-tight text-[var(--color-base)]">{title}</h1>
        {sub ? <p className="truncate text-sm text-[#5f5f66]">{sub}</p> : null}
      </div>
      {search ? <Search placeholder={search} /> : null}
      {children}
      <Link href="/dashboard/pos" className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-gold px-4 text-sm font-semibold text-ink hover:bg-gold-light"><Plus weight="bold" className="size-4" /><span className="hidden sm:inline">New order</span></Link>
      <span title={who} className="grid size-10 place-items-center rounded-full bg-[var(--color-base)] text-sm font-semibold text-cream">{initials}</span>
    </header>
  );
}
