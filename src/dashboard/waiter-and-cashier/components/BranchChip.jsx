'use client';
import Link from 'next/link';
import { createContext, useContext } from 'react';
import { CaretDown, Storefront } from '@/global/components/icons';

const Branch = createContext(null);

/** Gives the header the restaurant and branch the person works in today. Set once in StaffShell. */
export function BranchProvider({ value, children }) {
  return <Branch.Provider value={value}>{children}</Branch.Provider>;
}

/** Restaurant and branch in the header. With more than one branch it opens the branch picker. */
export function BranchChip() {
  const b = useContext(Branch);
  if (!b) return null;
  const body = (
    <>
      <span className="grid size-8 shrink-0 place-items-center rounded-[6px] bg-[var(--color-raise)] text-gold"><Storefront weight="fill" className="size-[18px]" aria-hidden /></span>
      <span className="hidden min-w-0 text-left sm:block">
        <span className="block max-w-40 truncate text-sm font-semibold leading-tight text-cream">{b.restaurant}</span>
        <span className="block max-w-40 truncate text-[11px] leading-tight text-blush">{b.branch} branch</span>
      </span>
      {b.multi ? <CaretDown weight="bold" className="size-3.5 shrink-0 text-blush transition-colors group-hover:text-gold" aria-hidden /> : null}
    </>
  );
  const cls = 'group inline-flex h-11 items-center gap-2.5 rounded-[8px] bg-rail pl-1.5 pr-3 ring-1 ring-line transition-colors';
  return b.multi
    ? <Link href="/dashboard/branch" aria-label={`${b.restaurant}, ${b.branch} branch. Switch branch`} className={`${cls} hover:ring-gold`}>{body}</Link>
    : <span aria-label={`${b.restaurant}, ${b.branch} branch`} className={cls}>{body}</span>;
}
