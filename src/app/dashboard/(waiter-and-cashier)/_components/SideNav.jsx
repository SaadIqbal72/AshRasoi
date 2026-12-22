'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { CaretDown, ChartLineUp, Receipt, SquaresFour, Sparkle, Table, Desktop, CookingPot, QrCode, CalendarCheck, Confetti, BookOpen, ListChecks, Package, Truck, Users, Clock, CalendarBlank, Wallet, UserList, Money, ChartBar, Storefront, Lightning, Gear, List, X, SignOut, ArrowsLeftRight, Hash } from '@phosphor-icons/react';
import { signOutAction, switchPersonAction } from '../../(auth)/_lib/actions';

const SECTIONS = [
  { items: [['Dashboard', null, SquaresFour], ['Analytics', null, ChartLineUp], ['AI insights', null, Sparkle]] },
  { title: 'Service', items: [['Orders', '/dashboard/orders', Receipt], ['Live tables', '/dashboard/live-tables', Table, [['Floor view', '/dashboard/live-tables'], ['Order cards', '/dashboard/live-tables/orders']]], ['Point of sale', '/dashboard/pos', Desktop], ['Kitchen', null, CookingPot], ['Tables and QR', null, QrCode], ['Reservations', null, CalendarCheck], ['Events', null, Confetti]] },
  { title: 'Menu and stock', items: [['Menu', null, BookOpen], ['Recipes', null, ListChecks], ['Inventory', null, Package], ['Purchasing', null, Truck]] },
  { title: 'Team', items: [['Employees', null, Users], ['Attendance', null, Clock], ['Shifts and leave', null, CalendarBlank], ['Payroll', null, Wallet]] },
  { title: 'Business', items: [['Customers', null, UserList], ['Expenses', null, Money], ['Reports', null, ChartBar], ['Branches', null, Storefront], ['Automations', null, Lightning], ['Settings', null, Gear]] },
];

/** Left menu in the Ash Rasoi colours. Screens that are not built yet are shown, but greyed out with "Soon". */
export function SideNav({ restaurant, branch, liveCount, multi }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav aria-label="Dashboard" className="flex h-full flex-col overflow-y-auto px-3 pb-4 pt-4 [scrollbar-width:thin]">
      <div className="flex items-center gap-2.5 px-2">
        <span className="grid size-8 place-items-center rounded-[8px] bg-gold text-ink"><svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M12 5a1.5 1.5 0 0 1 1.5 1.5v.6A7 7 0 0 1 19 14H5a7 7 0 0 1 5.5-6.9v-.6A1.5 1.5 0 0 1 12 5Zm-9 10.5h18v1.8H3z" /></svg></span>
        <span className="font-display text-xl text-cream">RestoraOS</span>
      </div>
      <Link href={multi ? '/dashboard/branch' : '/dashboard/live-tables'} className="mt-4 flex items-center gap-3 rounded-[8px] bg-rail px-3 py-2.5 ring-1 ring-line hover:ring-gold">
        <Storefront weight="fill" className="size-5 text-gold" aria-hidden />
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-cream">{restaurant}</span><span className="block truncate text-xs text-blush">{branch} branch</span></span>
        {multi ? <ArrowsLeftRight className="size-4 text-blush" aria-label="Switch branch" /> : null}
      </Link>
      {SECTIONS.map((s, i) => (
        <div key={i} className="mt-4">
          {s.title ? <p className="px-3 pb-1 text-[11px] font-semibold text-mute">{s.title}</p> : null}
          <ul className="space-y-0.5">
            {s.items.map(([label, href, Icon, kids]) => {
              const on = href && (path === href || path.startsWith(href + '/'));
              if (!href) return (
                <li key={label}><span className="flex cursor-not-allowed items-center gap-3 rounded-[6px] px-3 py-1.5 text-sm text-blush/45" title="Coming in a later step"><Icon className="size-[18px]" aria-hidden /><span className="flex-1">{label}</span><span className="rounded-full border border-line/70 px-1.5 text-[10px]">Soon</span></span></li>
              );
              return (
                <li key={label}>
                  <Link href={href} aria-current={on && !kids ? 'page' : undefined} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-[6px] px-3 py-1.5 text-sm font-medium transition-colors ${on ? 'bg-cream text-[var(--color-base)]' : 'text-cream hover:bg-raise'}`}>
                    <Icon weight={on ? 'fill' : 'regular'} className={`size-[18px] ${on ? 'text-[var(--color-base)]' : 'text-gold'}`} aria-hidden /><span className="flex-1">{label}</span>
                    {label === 'Live tables' && liveCount ? <span className={`grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold ${on ? 'bg-[var(--color-base)] text-cream' : 'bg-gold text-ink'}`}>{liveCount}</span> : null}
                    {kids ? <CaretDown className="size-3.5" aria-hidden /> : null}
                  </Link>
                  {kids && on ? (
                    <ul className="mt-0.5 space-y-0.5 rounded-b-[6px] bg-cream/95 pb-1.5">
                      {kids.map(([k, kh]) => <li key={k}><Link href={kh} aria-current={path === kh ? 'page' : undefined} className={`ml-6 block rounded-[5px] px-3 py-1.5 text-sm ${path === kh ? 'bg-gold/25 font-semibold text-[var(--color-base)]' : 'text-sub hover:text-[var(--color-base)]'}`}>{k}</Link></li>)}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="mt-auto space-y-2 pt-6">
        <form action={switchPersonAction}><button className="flex w-full items-center gap-2 rounded-[6px] px-3 py-2 text-sm font-medium text-cream ring-1 ring-line hover:ring-gold"><Hash className="size-4 text-gold" />Switch person</button></form>
        <form action={signOutAction}><button className="flex w-full items-center gap-2 rounded-[6px] bg-cream px-3 py-2 text-sm font-semibold text-[var(--color-base)] hover:bg-gold"><SignOut className="size-4" />Sign out</button></form>
      </div>
    </nav>
  );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open the menu" className="fixed left-3 top-3 z-40 grid size-10 place-items-center rounded-[8px] bg-[var(--color-base)] text-cream lg:hidden"><List className="size-5" /></button>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] bg-[var(--color-base)] lg:block">{nav}</aside>
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close the menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-night/60" />
          <aside className="relative h-full w-[260px] bg-[var(--color-base)]">{nav}<button type="button" onClick={() => setOpen(false)} aria-label="Close the menu" className="absolute right-2 top-3 grid size-9 place-items-center rounded-full text-cream hover:bg-raise"><X className="size-5" /></button></aside>
        </div>
      ) : null}
    </>
  );
}
