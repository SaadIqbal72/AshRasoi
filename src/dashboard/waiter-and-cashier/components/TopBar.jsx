import Link from 'next/link';
import { Plus } from '@/global/components/icons';
import { BranchChip } from './BranchChip';
import { Search } from './Search';
import { NavToggle } from './NavState';

/**
 * Page header as in Figma: a rounded bar on #4A0A10 with the menu button, the title and one line under it on the left;
 * search, the page's own buttons, New order (can be hidden), the branch and who is signed in on the right.
 */
export function TopBar({ title, sub, search, who, children, newOrder = true }) {
  const initials = String(who ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  return (
    <div data-topbar className="sticky top-0 z-20 bg-[#f5f5f6] px-1.5 pt-1.5 lg:pl-0">
      <header className="flex min-h-[5rem] flex-wrap items-center gap-3 rounded-[12px] bg-[#4A0A10] py-3 pl-3 pr-4 text-cream lg:pl-4 lg:pr-5">
        <NavToggle />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold leading-tight text-cream">{title}</h1>
          {sub ? <p className="mt-0.5 truncate text-sm text-blush">{sub}</p> : null}
        </div>
        {search ? <Search placeholder={search} /> : null}
        {children}
        {newOrder ? <Link href="/dashboard/pos" className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-gold px-4 text-sm font-semibold text-ink transition-colors hover:bg-gold-light"><Plus weight="bold" className="size-4" /><span className="hidden sm:inline">New order</span></Link> : null}
        <BranchChip />
        <span title={who} className="grid size-11 shrink-0 place-items-center rounded-full bg-[#fde3e0] text-sm font-semibold text-[#4A0A10]">{initials}</span>
      </header>
    </div>
  );
}
