'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { CalendarBlank, CaretLeft, CaretRight } from '@/global/components/icons';

const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s ?? ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const same = (a, b) => a && b && a.toDateString() === b.toDateString();

/**
 * A date field with the site's own calendar instead of the browser's.
 * It sends the date as YYYY-MM-DD under name, like <input type="date">. Days before minDays from today cannot be picked.
 * Keyboard: arrows move a day or a week, Page Up and Page Down change the month, Enter picks, Escape closes.
 */
export function DateField({ id, name, label = 'Date', icon, defaultValue, error, hint, className = '', minDays = 0, maxMonths = 12, onChange }) {
  const auto = useId();
  const fid = id ?? auto;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const min = new Date(today); min.setDate(min.getDate() + minDays);
  const max = new Date(today); max.setMonth(max.getMonth() + maxMonths);
  const [value, setValue] = useState(parse(defaultValue));
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => { const d = parse(defaultValue) ?? min; return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [focus, setFocus] = useState(parse(defaultValue) ?? min);
  const box = useRef(null);
  const grid = useRef(null);
  const btn = useRef(null);

  useEffect(() => {
    if (!open) return;
    const out = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', out); document.addEventListener('touchstart', out);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('touchstart', out); };
  }, [open]);
  useEffect(() => { if (open) grid.current?.querySelector('[data-focus="true"]')?.focus(); }, [open, focus]);

  const ok = (d) => d >= min && d <= max;
  const pick = (d) => { if (!ok(d)) return; setValue(d); setFocus(d); setOpen(false); onChange?.(iso(d)); btn.current?.focus(); };
  const moveTo = (d) => { if (d < min) d = new Date(min); if (d > max) d = new Date(max); setFocus(d); setView(new Date(d.getFullYear(), d.getMonth(), 1)); };
  const shift = (days, months = 0) => { const d = new Date(focus); d.setMonth(d.getMonth() + months); d.setDate(d.getDate() + days); moveTo(d); };
  const key = (e) => {
    const k = { ArrowLeft: [-1], ArrowRight: [1], ArrowUp: [-7], ArrowDown: [7], PageUp: [0, -1], PageDown: [0, 1] }[e.key];
    if (k) { e.preventDefault(); shift(k[0], k[1] ?? 0); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(focus); }
    if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); }
  };

  // the month grid, Monday first
  const first = new Date(view);
  const lead = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: 42 }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i - lead + 1));
  const weeks = cells.slice(35).every((d) => d.getMonth() !== view.getMonth()) ? cells.slice(0, 35) : cells;
  const canBack = new Date(view.getFullYear(), view.getMonth(), 0) >= min;
  const canNext = new Date(view.getFullYear(), view.getMonth() + 1, 1) <= max;
  const text = value ? value.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : 'Pick a date';
  const quick = [['Today', 0], ['This Friday', (5 - today.getDay() + 7) % 7], ['In 2 weeks', 14], ['In a month', 30]]
    .map(([l, n]) => { const d = new Date(today); d.setDate(d.getDate() + n); return [l, d]; }).filter(([, d]) => ok(d));

  return (
    <div ref={box} className={`relative ${className}`}>
      {name ? <input type="hidden" name={name} value={value ? iso(value) : ''} /> : null}
      <button ref={btn} id={fid} type="button" aria-haspopup="dialog" aria-expanded={open} aria-invalid={error ? true : undefined} aria-describedby={error ? `${fid}-error` : undefined}
        onClick={() => { setOpen((o) => !o); if (value) moveTo(value); }}
        className={`group flex w-full items-center gap-3 rounded-[4px] border bg-rail/70 p-2.5 pr-3 text-left transition-colors ${open ? 'border-gold' : 'border-line hover:border-gold'} ${error ? 'border-rose!' : ''}`}>
        <span className={`grid size-10 shrink-0 place-items-center rounded-[2px] transition-colors ${open ? 'bg-gold text-ink' : 'bg-raise text-gold'}`}>{icon ?? <CalendarBlank className="size-5" />}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.6875rem] text-mute">{label}</span>
          <span className={`mt-0.5 block truncate text-[0.9375rem] font-medium ${value ? 'text-cream' : 'text-mute/70'}`}>{text}</span>
        </span>
        <CalendarBlank weight="bold" className={`size-4 shrink-0 text-gold transition-transform duration-300 ${open ? 'scale-110' : ''}`} />
      </button>
      {error ? <p id={`${fid}-error`} className="mt-1.5 text-xs text-rose">{error}</p> : hint ? <p className="mt-1.5 text-xs text-mute">{hint}</p> : null}

      {open ? (
        <div role="dialog" aria-label={`Choose the ${label.toLowerCase()}`} onKeyDown={key}
          className="dropdown-panel absolute left-0 top-full z-50 mt-2 w-[min(340px,calc(100vw-2.5rem))] rounded-[8px] border border-gold/60 bg-[#2f080d] p-4 shadow-[0_24px_50px_-12px_rgb(0_0_0/.75)]">
          <div className="flex items-center justify-between">
            <button type="button" disabled={!canBack} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))} aria-label="Previous month"
              className="grid size-9 place-items-center rounded-full border border-line text-cream transition-colors hover:border-gold hover:bg-gold hover:text-ink disabled:pointer-events-none disabled:opacity-30"><CaretLeft weight="bold" className="size-4" /></button>
            <p aria-live="polite" className="font-display text-base text-cream">{view.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</p>
            <button type="button" disabled={!canNext} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))} aria-label="Next month"
              className="grid size-9 place-items-center rounded-full border border-line text-cream transition-colors hover:border-gold hover:bg-gold hover:text-ink disabled:pointer-events-none disabled:opacity-30"><CaretRight weight="bold" className="size-4" /></button>
          </div>
          <div role="grid" ref={grid} className="mt-4">
            <div role="row" className="grid grid-cols-7 pb-2">{DAYS.map((d, i) => <span key={d} role="columnheader" aria-label={d} className={`text-center text-[0.6875rem] font-semibold uppercase tracking-[0.08em] ${i > 4 ? 'text-gold' : 'text-mute'}`}>{d}</span>)}</div>
            {Array.from({ length: weeks.length / 7 }, (_, w) => (
              <div key={w} role="row" className="grid grid-cols-7 gap-1 py-0.5">
                {weeks.slice(w * 7, w * 7 + 7).map((d) => {
                  const inMonth = d.getMonth() === view.getMonth(), can = ok(d), on = same(d, value), now = same(d, today), f = same(d, focus);
                  return (
                    <button key={d.toISOString()} type="button" role="gridcell" aria-selected={on} aria-disabled={!can || undefined} disabled={!can}
                      tabIndex={f ? 0 : -1} data-focus={f} onClick={() => pick(d)} aria-label={d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                      className={`relative grid aspect-square place-items-center rounded-full text-sm transition-all duration-200
                        ${on ? 'bg-gold font-bold text-ink shadow-[0_6px_18px_-6px_rgb(212_175_55/.9)]' : can ? 'text-cream hover:bg-raise hover:text-gold-light' : 'text-mute/35'}
                        ${!inMonth && !on ? 'opacity-40' : ''} ${f && !on ? 'ring-1 ring-gold/70' : ''}`}>
                      {d.getDate()}
                      {now ? <span aria-hidden className={`absolute bottom-1 size-1 rounded-full ${on ? 'bg-ink' : 'bg-gold'}`} /> : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          {quick.length ? (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
              {quick.map(([l, d]) => <button key={l} type="button" onClick={() => pick(d)} className="rounded-full border border-line px-3 py-1 text-xs font-semibold text-blush transition-colors hover:border-gold hover:bg-gold hover:text-ink">{l}</button>)}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
