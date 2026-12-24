'use client';
/**
 * Motion for every website page:
 * - a new page starts at the top (Back and Forward still return to where the guest was) and fades in;
 * - sections, the cards inside them and their headings rise into view as the guest scrolls.
 * Only what starts below the screen is hidden, so nothing on the first screen blinks, and without scripts every section shows as normal.
 * The classes come off once the animation ends, so hover effects on cards keep working.
 */
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const CARDS = ':scope .grid > *, :scope ul > li, :scope ol > li, :scope [data-reveal]';
const TITLES = ':scope h1, :scope h2, :scope .eyebrow';

export function ScrollReveal() {
  const path = usePathname();
  const first = useRef(true);
  const back = useRef(false);

  // Back and Forward keep the browser's own scroll position
  useEffect(() => {
    const pop = () => { back.current = true; };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  useEffect(() => {
    const main = document.getElementById('main');
    if (first.current) first.current = false;
    else {
      if (!back.current && !window.location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      back.current = false;
      if (main && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        main.classList.remove('page-in'); void main.offsetWidth; main.classList.add('page-in');
      }
    }

    if (!main || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const done = (el) => { el.classList.remove('reveal', 'reveal-title', 'is-in'); el.style.removeProperty('--reveal-delay'); };
    const io = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      io.unobserve(el);
      el.addEventListener('animationend', (ev) => { if (ev.target === el) done(el); });
      el.classList.add('is-in');
    }), { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    const hide = (el, delay, title) => { el.classList.add('reveal'); if (title) el.classList.add('reveal-title'); if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`); io.observe(el); };
    const below = (el) => el.getBoundingClientRect().top > window.innerHeight * 0.92;
    // leave alone anything that already moves itself (carousels, pins, slides)
    const still = (el) => getComputedStyle(el).transform === 'none' && !el.closest('[data-no-reveal]');

    const raf = requestAnimationFrame(() => {
      const used = new Set();
      main.querySelectorAll('section').forEach((sec) => {
        if (sec.parentElement?.closest('section') || !below(sec) || !still(sec)) return;
        let cards = [...sec.querySelectorAll(CARDS)].filter((k) => !used.has(k) && still(k) && k.getBoundingClientRect().height > 0).slice(0, 40);
        cards = cards.filter((k) => !cards.some((o) => o !== k && o.contains(k))); // a card inside a card moves with its parent
        const titles = [...sec.querySelectorAll(TITLES)].filter((h) => still(h) && !cards.some((k) => k.contains(h)));
        // a row of cards comes in one after another, after the heading
        if (cards.length >= 2) {
          titles.forEach((h, i) => hide(h, i * 80, true));
          const rows = new Map();
          cards.forEach((k) => { used.add(k); const top = Math.round(k.getBoundingClientRect().top); rows.set(top, (rows.get(top) ?? -1) + 1); hide(k, 120 + Math.min(rows.get(top), 6) * 110); });
        } else if (titles.length) {
          titles.forEach((h, i) => hide(h, i * 80, true));
          [...sec.querySelectorAll(':scope p, :scope .btn, :scope img')].filter((x) => still(x) && !titles.some((h) => h.contains(x))).slice(0, 12)
            .forEach((x, i) => hide(x.tagName === 'IMG' ? x.parentElement : x, 160 + i * 70));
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
