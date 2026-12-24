'use client';
import { createContext, useCallback, useContext, useState } from 'react';
import { List, SidebarSimple } from '@/global/components/icons';
import { NAV_SLIM, NAV_WIDE } from '@/dashboard/waiter-and-cashier/lib/nav-size';

/**
 * Whether the side menu is collapsed (laptop) or open as a drawer (phone).
 * Shared by the menu and the toggle button at the left of each page header.
 * The collapsed state is kept in the dash-nav cookie, so the next page starts the same way.
 */
const Nav = createContext({ slim: false, drawer: false, toggleSlim: () => {}, setDrawer: () => {} });
export const useNav = () => useContext(Nav);

export function NavProvider({ collapsed = false, children }) {
  const [slim, setSlim] = useState(collapsed);
  const [drawer, setDrawer] = useState(false);
  const toggleSlim = useCallback(() => {
    const next = !slim;
    setSlim(next);
    document.querySelector('[data-dash-shell]')?.style.setProperty('--dash-nav', `${next ? NAV_SLIM : NAV_WIDE}px`);
    document.cookie = `dash-nav=${next ? 'slim' : 'wide'}; path=/; max-age=31536000; samesite=lax`;
  }, [slim]);
  return <Nav.Provider value={{ slim, drawer, toggleSlim, setDrawer }}>{children}</Nav.Provider>;
}

/** The menu button at the left of the header: collapses or expands the menu on a laptop, opens it on a phone. */
export function NavToggle() {
  const { slim, toggleSlim, setDrawer } = useNav();
  const btn = 'size-10 shrink-0 place-items-center rounded-[8px] bg-white/10 text-cream ring-1 ring-white/15 transition-colors hover:bg-gold hover:text-ink hover:ring-gold';
  return (
    <>
      <button type="button" onClick={() => setDrawer(true)} aria-label="Open the menu" className={`grid lg:hidden ${btn}`}><List className="size-5" /></button>
      <button type="button" onClick={toggleSlim} aria-label={slim ? 'Expand the menu' : 'Collapse the menu'} title={slim ? 'Expand the menu' : 'Collapse the menu'} aria-pressed={slim}
        className={`hidden lg:grid ${btn}`}><SidebarSimple className={`size-5 transition-transform duration-300 ${slim ? 'rotate-180' : ''}`} /></button>
    </>
  );
}
