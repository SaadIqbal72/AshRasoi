'use client';
import { createContext, useCallback, useContext, useState } from 'react';
import { DoubleCaretRight, List } from '@/global/components/icons';
import { NAV_SLIM, NAV_WIDE } from '@/dashboard/waiter-and-cashier/lib/nav-size';

/**
 * Whether the side menu is collapsed (laptop) or open as a drawer (phone).
 * Shared by the menu, the drawer button in each page header and the collapse button on the menu's edge.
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

/** The menu button at the left of the header, phone and tablet only: it opens the menu as a drawer. */
export function NavToggle() {
  const { setDrawer } = useNav();
  return (
    <button type="button" onClick={() => setDrawer(true)} aria-label="Open the menu"
      className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-white/10 text-cream ring-1 ring-white/15 transition-colors hover:bg-gold hover:text-ink hover:ring-gold lg:hidden"><List className="size-5" /></button>
  );
}

/**
 * Laptop: the collapse button sits on the seam between the menu and the page header, half on each,
 * level with the middle of the header. It rides the menu's edge as the menu opens and closes.
 */
export function EdgeToggle() {
  const { slim, toggleSlim } = useNav();
  return (
    <button type="button" onClick={toggleSlim} aria-label={slim ? 'Expand the menu' : 'Collapse the menu'} title={slim ? 'Expand the menu' : 'Collapse the menu'} aria-pressed={slim}
      style={{ left: 'calc(var(--dash-nav) - 3px - 14px)' }}
      className="fixed top-[32px] z-40 hidden size-7 place-items-center rounded-full bg-gold text-ink shadow-[0_2px_8px_rgb(0_0_0/.35)] ring-[3px] ring-[#f5f5f6] transition-[left,background-color,transform] duration-300 ease-[cubic-bezier(.22,1,.36,1)] hover:scale-110 hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold lg:grid">
      <DoubleCaretRight className={`size-4 transition-transform duration-300 [&_*]:[stroke-width:2.25] ${slim ? '' : 'rotate-180'}`} aria-hidden />
    </button>
  );
}
