'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { CaretDown, ChartLineUp, Receipt, SquaresFour, Sparkle, Table, Desktop, CookingPot, QrCode, CalendarCheck, Confetti, BookOpen, ListChecks, Package, Truck, Users, Clock, CalendarBlank, Wallet, UserList, Money, ChartBar, Storefront, Lightning, Gear, AddressBook, Invoice, FileText, HandCoins, List, X, SignOut, Hash, SidebarSimple } from '@phosphor-icons/react';
import { signOutAction, switchPersonAction } from '@/dashboard/auth/lib/actions';
import { NAV_SLIM, NAV_WIDE } from '@/dashboard/waiter-and-cashier/lib/nav-size';
import { NavPending, ProgressBar } from '@/dashboard/components/NavPending';

// [label, href, icon, kids, opts]. opts.exact: only that address (Dashboard). opts.alias: a second way to a page that has its
// own row elsewhere (the Invoices section), so it never lights up and the page's own row does.
const SECTIONS = [
  { items: [['Dashboard', '/dashboard', SquaresFour, null, { exact: true }], ['Analytics', '/dashboard/analytics', ChartLineUp], ['AI insights', '/dashboard/ai', Sparkle, [['Overview', '/dashboard/ai'], ['Conversations', '/dashboard/ai/conversations'], ['Workflow', '/dashboard/ai/workflow'], ['Meal ratings', '/dashboard/ai/ratings']]]] },
  { title: 'Service', items: [['Orders', '/dashboard/orders', Receipt], ['Live tables', '/dashboard/live-tables', Table, [['Floor view', '/dashboard/live-tables'], ['Order cards', '/dashboard/live-tables/orders']]], ['Point of sale', '/dashboard/pos', Desktop], ['Tables and QR', null, QrCode], ['Reservations', '/dashboard/host', CalendarCheck, [['Today', '/dashboard/host'], ['Calendar', '/dashboard/host/calendar'], ['All bookings', '/dashboard/host/bookings']]], ['Events', '/dashboard/events', Confetti, [['Enquiries and events', '/dashboard/events'], ['Calendar', '/dashboard/events/calendar']]]] },
  { title: 'Menu and kitchen', items: [['Menu', '/dashboard/menu', BookOpen], ['Kitchen', '/dashboard/kitchen', CookingPot, [['Tickets', '/dashboard/kitchen'], ['Dishes and sold out', '/dashboard/kitchen/dishes']]], ['Recipes', '/dashboard/recipes', ListChecks]] },
  { title: 'Inventory', items: [['Stock', '/dashboard/inventory', Package], ['Purchasing', '/dashboard/purchasing', Truck], ['Suppliers', '/dashboard/suppliers', AddressBook]] },
  { title: 'Invoices', items: [['Sales receipts', '/dashboard/orders', Invoice, null, { alias: true }], ['Expenses', '/dashboard/expenses', Money], ['Purchase orders', '/dashboard/purchasing', FileText, null, { alias: true }], ['Payslips', '/dashboard/payroll', HandCoins, null, { alias: true }], ['Reports', '/dashboard/reports/sales', ChartBar, [['Sales', '/dashboard/reports/sales'], ['Profit and loss', '/dashboard/reports/profit-and-loss'], ['Inventory', '/dashboard/reports/inventory'], ['Employees', '/dashboard/reports/employees'], ['Products', '/dashboard/reports/products']]]] },
  { title: 'Team', items: [['Employees', '/dashboard/team', Users], ['Attendance', '/dashboard/attendance', Clock], ['Shifts and leave', '/dashboard/shifts', CalendarBlank], ['Payroll', '/dashboard/payroll', Wallet]] },
  { title: 'Business', items: [['Customers', '/dashboard/customers', UserList], ['Branches', '/dashboard/branches', Storefront], ['Automations', null, Lightning], ['Settings', '/dashboard/settings', Gear]] },
];

const inside = (path, href, opts) => !!href && !opts?.alias && (path === href || (!opts?.exact && path.startsWith(href + '/')));
/** The group whose page is open, so its submenu starts expanded. */
const groupOf = (path) => SECTIONS.flatMap((s) => s.items).find(([, href, , kids]) => kids && (inside(path, href) || kids.some(([, kh]) => kh === path)))?.[0] ?? null;

/** Left menu in the Ash Rasoi colours. Collapses to icons on a laptop; then hovering an icon shows its menu. Screens not built yet are greyed out with "Soon". */
export function SideNav({ liveCount, collapsed = false }) {
  const path = usePathname();
  const router = useRouter();
  const [going, startGoing] = useTransition();
  const [drawer, setDrawer] = useState(false);
  const [slim, setSlim] = useState(collapsed);
  const [group, setGroup] = useState(() => groupOf(path)); // one submenu open at a time, as in Figma
  const [fly, setFly] = useState(null);
  const shut = useRef(null);
  const aside = useRef(null);

  // open the group of the page we landed on (after a link elsewhere)
  useEffect(() => { const g = groupOf(path); if (g) setGroup(g); setFly(null); }, [path]);
  useEffect(() => () => clearTimeout(shut.current), []);

  const toggleSlim = () => {
    const next = !slim;
    setSlim(next); setFly(null);
    aside.current?.closest('[data-dash-shell]')?.style.setProperty('--dash-nav', `${next ? NAV_SLIM : NAV_WIDE}px`);
    document.cookie = `dash-nav=${next ? 'slim' : 'wide'}; path=/; max-age=31536000; samesite=lax`;
  };
  const toggleGroup = (label) => setGroup((g) => (g === label ? null : label));

  // flyout next to an icon while the menu is collapsed
  const show = (e, item) => {
    clearTimeout(shut.current);
    const r = e.currentTarget.getBoundingClientRect();
    const tall = 56 + (item.kids?.length ?? 0) * 36 + (item.note ? 20 : 0);
    setFly({ ...item, top: Math.max(8, Math.min(r.top - 6, window.innerHeight - tall - 8)), left: r.right + 10 });
  };
  const hide = () => { clearTimeout(shut.current); shut.current = setTimeout(() => setFly(null), 140); };
  const hover = (slimNow, item) => (slimNow ? { onMouseEnter: (e) => show(e, item), onMouseLeave: hide, onFocus: (e) => show(e, item), onBlur: hide } : {});

  // The markup is the same open or collapsed: icons never move, only the width animates and the words fade.
  // Icons sit 22px in (10px gutter + 12px row padding), the middle of the 64px collapsed menu.
  const fade = (s) => `transition-opacity duration-200 ${s ? 'pointer-events-none opacity-0' : 'opacity-100 delay-100'}`;
  const nav = (s) => (
    <nav aria-label="Dashboard" className="flex h-full flex-col">
      {/* logo stays put; only the menu under it scrolls */}
      <div className="relative flex h-[4.25rem] shrink-0 items-center gap-2.5 overflow-hidden px-3.5">
        {s ? (
          <button type="button" onClick={toggleSlim} aria-label="Expand the menu" title="Expand the menu" className="group/logo relative grid size-9 shrink-0 place-items-center rounded-[8px] bg-gold text-ink">
            <svg viewBox="0 0 24 24" className="size-5 transition-opacity group-hover/logo:opacity-0" fill="currentColor" aria-hidden><path d="M12 5a1.5 1.5 0 0 1 1.5 1.5v.6A7 7 0 0 1 19 14H5a7 7 0 0 1 5.5-6.9v-.6A1.5 1.5 0 0 1 12 5Zm-9 10.5h18v1.8H3z" /></svg>
            <SidebarSimple weight="bold" className="absolute size-5 opacity-0 transition-opacity group-hover/logo:opacity-100" aria-hidden />
          </button>
        ) : (
          <span className="grid size-9 shrink-0 place-items-center rounded-[8px] bg-gold text-ink"><svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M12 5a1.5 1.5 0 0 1 1.5 1.5v.6A7 7 0 0 1 19 14H5a7 7 0 0 1 5.5-6.9v-.6A1.5 1.5 0 0 1 12 5Zm-9 10.5h18v1.8H3z" /></svg></span>
        )}
        <span className={`flex-1 whitespace-nowrap font-display text-[1.375rem] text-cream ${fade(s)}`}>RestoraOS</span>
        <button type="button" onClick={toggleSlim} aria-label="Collapse the menu" title="Collapse the menu" tabIndex={s ? -1 : undefined}
          className={`hidden size-9 shrink-0 place-items-center rounded-[8px] text-blush hover:bg-raise hover:text-gold lg:grid ${fade(s)}`}>
          <SidebarSimple className="size-5" />
        </button>
      </div>

      <div className="dash-nav-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2.5 pb-2">
      {SECTIONS.map((sec, i) => (
        <div key={i} className={i ? 'mt-4' : 'mt-1'}>
          {sec.title ? (
            <div className="relative h-6">
              <p className={`whitespace-nowrap px-3 pt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-mute ${fade(s)}`}>{sec.title}</p>
              <span aria-hidden className={`absolute left-3 top-1/2 h-px w-5 bg-line transition-opacity duration-200 ${s ? 'opacity-100' : 'opacity-0'}`} />
            </div>
          ) : null}
          <ul className="space-y-0.5">
            {sec.items.map(([label, href, Icon, kids, opts]) => {
              const childOn = kids?.some(([, kh]) => kh === path);
              const on = inside(path, href, opts) || childOn;
              const count = label === 'Live tables' && liveCount ? liveCount : 0;
              const row = 'relative flex h-9 w-full items-center gap-3 overflow-hidden whitespace-nowrap rounded-[6px] px-3 text-sm transition-colors duration-150';
              const dot = count ? <span className={`absolute -right-1.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-gold px-1 text-[9px] font-bold text-ink transition-opacity duration-200 ${s ? 'opacity-100' : 'opacity-0'}`}>{count}</span> : null;
              const badge = count ? <span className={`grid min-w-5 place-items-center rounded-full px-1.5 text-[11px] font-bold ${on && !kids ? 'bg-[var(--color-base)] text-cream' : 'bg-gold text-ink'} ${fade(s)}`}>{count}</span> : null;
              const text = <span className={`min-w-0 flex-1 truncate text-left ${fade(s)}`}>{label}</span>;

              if (!href) return (
                <li key={label} {...hover(s, { label, soon: true })}>
                  <span className={`${row} cursor-not-allowed text-blush/45`} title={s ? undefined : 'Coming in a later step'} tabIndex={s ? 0 : undefined} aria-label={`${label}, soon`}>
                    <Icon className="size-5 shrink-0" aria-hidden />{text}
                    <span className={`rounded-full border border-line/70 px-1.5 text-[10px] ${fade(s)}`}>Soon</span>
                  </span>
                </li>
              );

              if (!kids) return (
                <li key={label} {...hover(s, { label, href, count })}>
                  <Link href={href} aria-current={on ? 'page' : undefined} onClick={() => setDrawer(false)}
                    className={`${row} font-medium ${on ? 'bg-cream text-[var(--color-base)]' : 'text-cream hover:bg-raise'}`}>
                    <span className="relative shrink-0"><Icon weight={on ? 'fill' : 'regular'} className={`size-5 ${on ? 'text-[var(--color-base)]' : 'text-gold'}`} aria-hidden />{dot}</span>{text}{badge}<NavPending />
                  </Link>
                </li>
              );

              // open submenu: a white tab cut into the menu, joined to its right edge (Figma "Reservations")
              const open = group === label && !s;
              const panel = `sub-${label.replace(/\W+/g, '-').toLowerCase()}`;
              const corner = (at) => <span aria-hidden className={`pointer-events-none absolute right-0 size-3 transition-opacity duration-200 ${at === 'top' ? '-top-3' : '-bottom-3'} ${open ? 'opacity-100' : 'opacity-0'}`} style={{ background: `radial-gradient(circle at 0 ${at === 'top' ? '0' : '100%'}, transparent 11.5px, #fff 12px)` }} />;
              return (
                <li key={label} {...hover(s, { label, href, kids, count })} className={`relative -mr-2.5 rounded-l-[10px] pr-2.5 transition-colors duration-200 ${open ? 'bg-white' : ''}`}>
                  {corner('top')}{corner('bottom')}
                  <button type="button" onClick={() => (s ? startGoing(() => router.push(kids[0][1])) : toggleGroup(label))} aria-expanded={s ? undefined : open} aria-controls={s ? undefined : panel}
                    className={`${row} ${open ? 'font-semibold text-[var(--color-base)]' : `font-medium text-cream ${on ? 'bg-raise' : 'hover:bg-raise'}`}`}>
                    <span className="relative shrink-0"><Icon weight={on && !open ? 'fill' : 'regular'} className={`size-5 transition-colors ${open ? 'text-[var(--color-base)]' : 'text-gold'}`} aria-hidden />{dot}</span>
                    {text}{badge}
                    <CaretDown weight="bold" className={`size-3.5 shrink-0 transition-[transform,opacity] duration-200 ease-out ${open ? 'rotate-180 text-[var(--color-base)]' : 'text-blush'} ${s ? 'opacity-0' : 'opacity-100'}`} aria-hidden />
                  </button>
                  <div id={panel} className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`} inert={!open || undefined}>
                    <ul className="min-h-0 space-y-0.5 overflow-hidden pb-2">
                      {kids.map(([k, kh]) => {
                        const here = path === kh;
                        return (
                          <li key={k}>
                            <Link href={kh} aria-current={here ? 'page' : undefined} onClick={() => setDrawer(false)}
                              className={`relative ml-8 mr-0.5 block truncate rounded-[6px] px-3 py-1.5 text-sm transition-colors duration-150 ${here ? 'bg-[#fdecea] font-semibold text-[var(--color-base)]' : 'text-[#5f5f66] hover:bg-[#f5f5f6] hover:text-[#1f1f1f]'}`}>{k}<NavPending /></Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      </div>

      <div className="shrink-0 space-y-2 border-t border-line/60 px-2.5 pb-4 pt-3">
        <form action={switchPersonAction}><button {...hover(s, { label: 'Switch person' })} aria-label="Switch person"
          className="flex h-9 w-full items-center gap-2 overflow-hidden whitespace-nowrap rounded-[6px] px-3.5 text-sm font-medium text-cream ring-1 ring-line transition-colors hover:ring-gold"><Hash className="size-4 shrink-0 text-gold" /><span className={fade(s)}>Switch person</span></button></form>
        <form action={signOutAction}><button {...hover(s, { label: 'Sign out' })} aria-label="Sign out"
          className="flex h-9 w-full items-center gap-2 overflow-hidden whitespace-nowrap rounded-[6px] bg-cream px-3.5 text-sm font-semibold text-[var(--color-base)] transition-colors hover:bg-gold"><SignOut className="size-4 shrink-0" /><span className={fade(s)}>Sign out</span></button></form>
      </div>
    </nav>
  );

  return (
    <>
      <button type="button" onClick={() => setDrawer(true)} aria-label="Open the menu" className="fixed left-3 top-3 z-40 grid size-10 place-items-center rounded-[8px] bg-raise text-cream ring-1 ring-line lg:hidden"><List className="size-5" /></button>
      <ProgressBar on={going} />
      <aside ref={aside} className="fixed bottom-1.5 left-1.5 top-1.5 z-30 hidden w-[calc(var(--dash-nav)-12px)] overflow-hidden rounded-[12px] bg-[var(--color-base)] transition-[width] duration-300 ease-[cubic-bezier(.22,1,.36,1)] lg:block">{nav(slim)}</aside>

      {slim && fly ? (
        <div role="tooltip" onMouseEnter={() => clearTimeout(shut.current)} onMouseLeave={hide}
          style={{ position: 'fixed', top: fly.top, left: fly.left }}
          className="dropdown-panel z-[70] hidden min-w-48 rounded-[6px] border border-gold/60 bg-[#2f080d] p-1.5 text-cream shadow-[0_24px_50px_-12px_rgb(0_0_0/.7)] lg:block">
          <span aria-hidden className="absolute -left-[11px] top-0 h-full w-[11px]" />
          <p className="flex items-center gap-2 px-3 py-2 text-sm font-semibold">
            <span className="flex-1">{fly.label}</span>
            {fly.count ? <span className="grid min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[11px] font-bold text-ink">{fly.count}</span> : null}
            {fly.soon ? <span className="rounded-full border border-line px-1.5 text-[10px] font-normal text-blush">Soon</span> : null}
          </p>
          {fly.note ? <p className="-mt-1.5 px-3 pb-2 text-xs text-blush">{fly.note}</p> : null}
          {fly.kids ? (
            <ul className="border-t border-line/60 pt-1.5">
              {fly.kids.map(([k, kh]) => {
                const here = path === kh;
                return (
                  <li key={k}><Link href={kh} aria-current={here ? 'page' : undefined}
                    className={`relative block rounded-[4px] py-2 pl-4 pr-3 text-sm transition-colors hover:bg-raise ${here ? 'font-semibold text-gold' : 'text-cream'}`}>
                    <span aria-hidden className={`absolute inset-y-2 left-1 w-[3px] rounded-full ${here ? 'bg-gold' : 'bg-transparent'}`} />{k}<NavPending />
                  </Link></li>
                );
              })}
            </ul>
          ) : null}
        </div>
      ) : null}

      {drawer ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close the menu" onClick={() => setDrawer(false)} className="absolute inset-0 bg-night/60" />
          <aside className="relative h-full w-[280px] bg-[var(--color-base)]">{nav(false)}<button type="button" onClick={() => setDrawer(false)} aria-label="Close the menu" className="absolute right-2 top-3 grid size-9 place-items-center rounded-full text-cream hover:bg-raise"><X className="size-5" /></button></aside>
        </div>
      ) : null}
    </>
  );
}
