'use client';
import { useLayoutEffect, useRef, useState } from 'react';

/**
 * Pill tabs, the same shape as the dashboard's (a rounded bar with the chosen pill filled), in the website's colours.
 * A gold pill slides to the chosen tab. options: [{ value, label, icon?, count? }]. value null means none is chosen.
 */
export function PillTabs({ options, value, onChange, label, className = '' }) {
  const bar = useRef(null);
  const [mark, setMark] = useState(null);

  useLayoutEffect(() => {
    const place = () => {
      const el = bar.current?.querySelector('[aria-selected="true"]');
      if (!el) { setMark(null); return; }
      setMark({ left: el.offsetLeft, width: el.offsetWidth });
      // keep the chosen tab in view when the bar scrolls sideways on phones
      const b = bar.current;
      if (el.offsetLeft < b.scrollLeft || el.offsetLeft + el.offsetWidth > b.scrollLeft + b.clientWidth) b.scrollTo({ left: el.offsetLeft - 16, behavior: 'smooth' });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [value, options.length]);

  const key = (e) => {
    const i = options.findIndex((o) => o.value === value);
    const n = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!n) return;
    e.preventDefault();
    const next = options[(Math.max(i, 0) + n + options.length) % options.length];
    onChange(next.value);
    requestAnimationFrame(() => bar.current?.querySelector('[aria-selected="true"]')?.focus());
  };

  return (
    <div ref={bar} role="tablist" aria-label={label} onKeyDown={key}
      className={`scrollbar-none relative inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-rail/70 p-1 backdrop-blur ${className}`}>
      <span aria-hidden className={`absolute inset-y-1 rounded-full bg-gold shadow-[0_8px_24px_-10px_rgb(212_175_55/.8)] transition-[left,width,opacity] duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${mark ? 'opacity-100' : 'opacity-0'}`}
        style={mark ? { left: mark.left, width: mark.width } : undefined} />
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={on} tabIndex={on || (value == null && o === options[0]) ? 0 : -1} onClick={() => onChange(o.value)}
            className={`relative z-[1] inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-300 ${on ? 'text-ink' : 'text-blush hover:bg-raise/70 hover:text-cream'}`}>
            {o.icon}{o.label}
            {o.count != null ? <span className={`rounded-full px-1.5 text-[11px] leading-5 transition-colors duration-300 ${on ? 'bg-ink text-gold' : 'bg-raise text-blush'}`}>{o.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
