'use client';
import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from '@/global/components/icons';

/**
 * A row of cards that slides: swipe on phones, drag with the mouse, the arrow buttons or the arrow keys.
 * head sits on the left of the arrows. itemClass sets how wide each card is (for example "w-[82%] lg:w-[calc((100%-48px)/3)]").
 * autoplay (ms) moves on by itself and stops while the guest hovers, focuses or touches the row.
 */
export function Carousel({ children, label, head, extra, itemClass = 'w-[82%] sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-48px)/3)]', autoplay = 0, className = '', tone = 'dark' }) {
  const track = useRef(null);
  const [at, setAt] = useState(0);
  const [edge, setEdge] = useState({ start: true, end: false });
  const [hold, setHold] = useState(false);
  const drag = useRef(null);
  const items = Children.toArray(children);

  const read = useCallback(() => {
    const t = track.current; if (!t) return;
    const max = t.scrollWidth - t.clientWidth;
    setEdge({ start: t.scrollLeft < 8, end: t.scrollLeft > max - 8 });
    const first = t.children[0];
    const step = first ? first.getBoundingClientRect().width + parseFloat(getComputedStyle(t).columnGap || '0') : 1;
    setAt(Math.min(items.length - 1, Math.round(t.scrollLeft / step)));
  }, [items.length]);

  const go = useCallback((dir) => {
    const t = track.current; if (!t) return;
    const first = t.children[0]; if (!first) return;
    const step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(t).columnGap || '0');
    const max = t.scrollWidth - t.clientWidth;
    if (dir > 0 && t.scrollLeft > max - 8) t.scrollTo({ left: 0, behavior: 'smooth' });
    else if (dir < 0 && t.scrollLeft < 8) t.scrollTo({ left: max, behavior: 'smooth' });
    else t.scrollBy({ left: dir * step, behavior: 'smooth' });
  }, []);

  const goTo = (i) => {
    const t = track.current; const k = t?.children[i]; if (!k) return;
    t.scrollTo({ left: k.offsetLeft - t.children[0].offsetLeft, behavior: 'smooth' });
  };

  useEffect(() => { read(); const r = () => read(); window.addEventListener('resize', r); return () => window.removeEventListener('resize', r); }, [read]);
  useEffect(() => {
    if (!autoplay || hold || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => { if (!document.hidden) go(1); }, autoplay);
    return () => clearInterval(id);
  }, [autoplay, hold, go]);

  // drag with the mouse; a drag does not count as a click on the card
  const down = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
    track.current.style.scrollSnapType = 'none';
  };
  const move = (e) => {
    const d = drag.current; if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 5) d.moved = true;
    track.current.scrollLeft = d.left - dx;
  };
  const up = () => {
    const d = drag.current; if (!d) return;
    track.current.style.scrollSnapType = '';
    setTimeout(() => { drag.current = null; }, 0);
  };

  const dark = tone === 'dark';
  const arrow = `grid size-12 place-items-center rounded-full border transition-all duration-300 disabled:opacity-30 ${dark ? 'border-line text-cream hover:border-gold hover:bg-gold hover:text-ink' : 'border-edge text-ink hover:border-gold hover:bg-gold'}`;
  return (
    <div className={className} onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocusCapture={() => setHold(true)} onBlurCapture={() => setHold(false)} onTouchStart={() => setHold(true)}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        {head}
        <div className="flex items-center gap-4">
          {extra}
          <div className={`flex gap-2 ${items.length > 1 ? '' : 'hidden'}`}>
            <button type="button" onClick={() => go(-1)} aria-label="Previous" className={arrow}><ArrowLeft weight="bold" className="size-5" /></button>
            <button type="button" onClick={() => go(1)} aria-label="Next" className={arrow}><ArrowRight weight="bold" className="size-5" /></button>
          </div>
        </div>
      </div>
      <ul ref={track} aria-label={label} tabIndex={0} onScroll={read}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        onClickCapture={(e) => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}
        className="scrollbar-none -mx-5 mt-10 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-2 outline-none lg:mx-0 lg:mt-14 lg:scroll-px-0 lg:gap-6 lg:px-0 [&_a]:select-none [&_img]:pointer-events-none">
        {items.map((c, i) => <li key={i} className={`shrink-0 snap-start ${itemClass}`} aria-roledescription="slide" aria-label={`${i + 1} of ${items.length}`}>{c}</li>)}
      </ul>
      <div className={`mt-8 flex items-center gap-5 ${items.length > 1 ? '' : 'hidden'}`}>
        <span className={`font-display text-sm tabular-nums ${dark ? 'text-gold-light' : 'text-ink'}`}>{String(at + 1).padStart(2, '0')}<span className={dark ? 'text-mute' : 'text-sub'}> / {String(items.length).padStart(2, '0')}</span></span>
        <div className="flex flex-1 gap-1.5" role="group" aria-label="Go to a slide">
          {items.map((_, i) => (
            <button key={i} type="button" onClick={() => goTo(i)} aria-label={`Slide ${i + 1}`} aria-current={i === at ? 'true' : undefined}
              className="group h-6 flex-1"><span className={`block h-[2px] rounded-full transition-all duration-500 ${i === at ? 'bg-gold' : dark ? 'bg-line group-hover:bg-mute' : 'bg-edge group-hover:bg-sub'}`} /></button>
          ))}
        </div>
        <span className="sr-only" aria-live="polite">{edge.end ? 'End of the list' : ''}</span>
      </div>
    </div>
  );
}
