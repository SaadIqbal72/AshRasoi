'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Handbag, List, Sparkle, User, X, Armchair } from '@/global/components/icons';
import { Logo } from '@/global/components/Logo';
import { LiveDot } from '@/website/components/ui/LiveDot';
import { NAV } from './nav';
import { useCart } from '@/website/components/cart/CartProvider';

const OVERLAY = ['/', '/about', '/events'];
const isOn = (path, href) => (href === '/' ? path === '/' : path === href || path.startsWith(href + '/'));

const initials = (n) => String(n ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'G';

/** My account: the guest's photo; with no photo their initials (as in the dashboard); signed out, a person icon. */
function Me({ guest, small }) {
  const box = small ? 'size-8' : 'size-9';
  return (
    <Link href="/account" aria-label={guest ? `My account, ${guest.name}` : 'Sign in or create an account'} title={guest ? guest.name : 'Sign in'}
      className="group grid size-11 place-items-center">
      {guest ? (
        <span className={`grid ${box} place-items-center overflow-hidden rounded-full ring-2 ring-gold/70 ring-offset-2 ring-offset-transparent transition-all duration-300 group-hover:ring-gold-light`}>
          {guest.avatar
            ? <img src={guest.avatar} alt="" className="size-full object-cover" />
            : <span className="grid size-full place-items-center bg-[#fde3e0] text-[0.75rem] font-bold text-[var(--color-base)]">{initials(guest.name)}</span>}
        </span>
      ) : (
        <span className={`grid ${box} place-items-center rounded-full border border-line transition-colors duration-300 group-hover:border-gold group-hover:text-gold-light`}><User className="size-5" /></span>
      )}
    </Link>
  );
}

function Bag({ size = 22 }) {
  const c = useCart();
  return (
    <button type="button" onClick={() => c.setOpen(true)} aria-label={c.count ? `Your order, ${c.count} dishes` : 'Your order'} className="relative grid size-11 place-items-center hover:text-gold-light">
      <Handbag style={{ width: size, height: size }} />
      {c.count ? <span className="absolute right-1 top-1 grid min-w-[18px] place-items-center rounded-full bg-gold px-1 text-[0.625rem] font-bold leading-[18px] text-ink">{c.count}</span> : null}
    </button>
  );
}

export function SiteHeader({ name, tablesFree, overlay, guest }) {
  const path = usePathname();
  overlay = overlay ?? OVERLAY.includes(path);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);

  const solid = scrolled || !overlay;
  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${solid ? 'border-b border-line/60 bg-base/95 backdrop-blur' : 'bg-transparent'}`}>
      <div className="site-container flex h-[4.5rem] items-center justify-between gap-6 lg:h-[5.5rem]">
        <Logo name={name} />
        <nav aria-label="Main" className="hidden items-center gap-6 xl:flex">
          {NAV.map((n) => {
            const on = isOn(path, n.href);
            return (
              <Link key={n.href} href={n.href} aria-current={on ? 'page' : undefined}
                className={`inline-flex items-center gap-2 text-[0.8125rem] font-semibold uppercase tracking-[0.08em] ${on ? 'text-gold' : 'text-cream hover:text-gold-light'}`}>
                {n.live ? <LiveDot /> : null}{n.label}
              </Link>
            );
          })}
        </nav>
        <div className="hidden items-center gap-2 xl:flex">
          <Link href="/chat" className="bell-cta relative inline-flex h-10 items-center gap-2 rounded-full pl-1.5 pr-4 text-[0.75rem] font-bold uppercase tracking-[0.08em] text-ink">
            <span className="grid size-7 place-items-center rounded-full bg-ink text-gold"><Sparkle weight="fill" className="size-4" /></span>Ask Bell
            <span className="absolute -right-1.5 -top-2 rounded-full bg-live px-1.5 py-px text-[0.5625rem] font-bold tracking-normal text-cream">AI</span>
          </Link>
          <Me guest={guest} />
          <Bag />
          <Link href="/live-tables" className="btn btn-gold btn-sm ml-2"><Armchair className="size-4" />Reserve a table</Link>
        </div>
        <div className="flex items-center xl:hidden">
          <Link href="/chat" aria-label="Ask Bell, our AI agent" className="bell-cta mr-1 grid size-10 place-items-center rounded-full text-ink"><Sparkle weight="fill" className="size-5" /></Link>
          <Me guest={guest} small />
          <Bag />
          <button type="button" aria-label="Open the menu" aria-expanded={open} onClick={() => setOpen(true)} className="grid size-11 place-items-center"><List className="size-[26px]" /></button>
        </div>
      </div>

      {open ? (
        <div role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-base xl:hidden">
          <div className="flex h-[4.5rem] items-center justify-between px-5">
            <Logo name={name} />
            <button type="button" aria-label="Close the menu" onClick={() => setOpen(false)} className="grid size-11 place-items-center"><X className="size-6" /></button>
          </div>
          <nav aria-label="Main" className="flex-1 overflow-y-auto px-5">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
                className={`flex items-center justify-between border-b border-line py-4 font-display text-2xl ${isOn(path, n.href) ? 'italic text-gold' : 'text-cream'}`}>
                {n.label}
                {n.live ? <span className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-gold-light"><LiveDot />{tablesFree} free</span> : null}
              </Link>
            ))}
          </nav>
          <div className="space-y-4 border-t border-line p-5">
            <div className="flex justify-between">
              <Link href="/account" className="link-caps">My account</Link>
              <Link href="/chat" className="link-caps !text-gold">Ask Bell, AI</Link>
              <Link href="/track" className="link-caps">Track order</Link>
            </div>
            <Link href="/live-tables" className="btn btn-gold w-full"><Armchair className="size-4" />Reserve a table</Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
