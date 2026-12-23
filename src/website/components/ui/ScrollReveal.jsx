'use client';
/**
 * Sections, and the cards inside them, rise softly into view as the guest scrolls.
 * Only what starts below the screen is hidden, so nothing on the first screen blinks, and without scripts every section shows as normal.
 * The classes come off once the animation ends, so hover effects on cards keep working.
 */
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

const CARDS = ':scope .grid > *, :scope ul > li, :scope ol > li';

export function ScrollReveal() {
  const path = usePathname();
  useEffect(() => {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const main = document.getElementById('main');
    if (!main) return;
    const done = (el) => { el.classList.remove('reveal', 'is-in'); el.style.removeProperty('--reveal-delay'); };
    const io = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      io.unobserve(el);
      el.addEventListener('animationend', (ev) => { if (ev.target === el) done(el); });
      el.classList.add('is-in');
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.05 });
    const hide = (el, delay) => { el.classList.add('reveal'); if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`); io.observe(el); };
    const below = (el) => el.getBoundingClientRect().top > window.innerHeight;
    // leave alone anything that already moves itself (carousels, pins, slides)
    const still = (el) => getComputedStyle(el).transform === 'none' && !el.closest('[data-no-reveal]');

    const raf = requestAnimationFrame(() => {
      const used = new Set();
      main.querySelectorAll('section').forEach((sec) => {
        if (sec.parentElement?.closest('section') || !below(sec) || !still(sec)) return;
        let cards = [...sec.querySelectorAll(CARDS)].filter((k) => !used.has(k) && still(k) && k.getBoundingClientRect().height > 0).slice(0, 40);
        cards = cards.filter((k) => !cards.some((o) => o !== k && o.contains(k))); // a card inside a card moves with its parent
        // a row of cards comes in one after another; otherwise the whole section comes in at once
        if (cards.length >= 2) {
          const rows = new Map();
          cards.forEach((k) => { used.add(k); const top = Math.round(k.offsetTop); rows.set(top, (rows.get(top) ?? -1) + 1); hide(k, Math.min(rows.get(top), 6) * 90); });
          [...sec.querySelectorAll(':scope h1, :scope h2, :scope .eyebrow')].filter((h) => still(h) && !cards.some((k) => k.contains(h))).forEach((h) => hide(h, 0));
        } else hide(sec, 0);
      });
    });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      main.querySelectorAll('.reveal').forEach(done);
    };
  }, [path]);
  return null;
}
