'use client';
import { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CaretDown, Check } from '@/global/components/icons';

const text = (n) => Children.toArray(n).map((c) => (typeof c === 'string' || typeof c === 'number' ? String(c) : isValidElement(c) ? text(c.props.children) : '')).join('');

/** Reads <option> children (also inside arrays and fragments) into { value, label, disabled }. */
function readOptions(children, out = []) {
  Children.forEach(children, (c) => {
    if (!isValidElement(c)) return;
    if (c.type === 'option') { const label = text(c.props.children); out.push({ value: String(c.props.value ?? label), label, disabled: !!c.props.disabled }); }
    else readOptions(c.props.children, out);
  });
  return out;
}

/**
 * Drop-in for a native <select> that looks like the website's dropdown (cream panel, gold bar on the
 * picked option, check mark). Takes the same <option> children, value / defaultValue, name, required,
 * disabled, and calls onChange with { target: { value, name } }. Mouse, touch and keyboard all work.
 */
export function Select({ children, value, defaultValue, onChange, name, id, required, disabled, className = '', 'aria-label': ariaLabel, 'aria-invalid': ariaInvalid, 'aria-describedby': describedBy, bare = false }) {
  const options = readOptions(children);
  const auto = useId();
  const listId = `${id ?? auto}-list`;
  const [own, setOwn] = useState(String(defaultValue ?? options[0]?.value ?? ''));
  const v = value !== undefined ? String(value ?? '') : own;
  const cur = options.find((o) => o.value === v) ?? options[0];
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const [pos, setPos] = useState(null);
  const btn = useRef(null), panel = useRef(null), native = useRef(null);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect(); if (!r) return;
    const below = window.innerHeight - r.bottom, up = below < 240 && r.top > below;
    setPos({ left: r.left, width: r.width, top: up ? undefined : r.bottom + 6, bottom: up ? window.innerHeight - r.top + 6 : undefined, max: Math.max(160, Math.min(288, (up ? r.top : below) - 16)) });
  }, []);

  useLayoutEffect(() => { if (open) place(); }, [open, place]);
  useEffect(() => {
    if (!open) return;
    setHi(Math.max(0, options.findIndex((o) => o.value === v)));
    const out = (e) => { if (!btn.current?.contains(e.target) && !panel.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', out); document.addEventListener('touchstart', out);
    window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('touchstart', out); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (open) panel.current?.querySelector(`[data-i="${hi}"]`)?.scrollIntoView({ block: 'nearest' }); }, [hi, open]);

  const pick = (o) => {
    if (!o || o.disabled) return;
    if (value === undefined) setOwn(o.value);
    if (o.value !== v) onChange?.({ target: { value: o.value, name }, currentTarget: { value: o.value, name } });
    setOpen(false); btn.current?.focus();
  };
  const key = (e) => {
    if (disabled) return;
    if (e.key === 'Escape') { if (open) { e.stopPropagation(); setOpen(false); } return; }
    if (e.key === 'Tab') { setOpen(false); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { setOpen(true); return; }
      const step = e.key === 'ArrowDown' ? 1 : -1;
      let i = hi; for (let k = 0; k < options.length; k++) { i = (i + step + options.length) % options.length; if (!options[i].disabled) break; }
      setHi(i); return;
    }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (open) pick(options[hi]); else setOpen(true); return; }
    if (e.key.length === 1 && open) { const i = options.findIndex((o) => o.label.toLowerCase().startsWith(e.key.toLowerCase())); if (i >= 0) setHi(i); }
  };

  const look = bare ? 'h-full min-w-0 flex-1 bg-transparent text-[1rem] text-dash-ink outline-none' : `${/(^|\s)h-\d/.test(className) ? '' : 'h-10 '}${className}`;
  return (
    <span className={`relative ${bare ? 'flex h-full min-w-0 flex-1' : 'block'}`} onKeyDown={key}>
      <button ref={btn} id={id} type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId}
        aria-label={ariaLabel} aria-invalid={ariaInvalid} aria-describedby={describedBy}
        onClick={() => setOpen((o) => !o)}
        className={`${look} flex cursor-pointer items-center gap-2 text-left font-normal disabled:cursor-not-allowed ${open && !bare ? 'border-gold! ring-2 ring-gold/25' : ''} ${bare ? '' : 'hover:border-gold'}`}>
        <span className={`min-w-0 flex-1 truncate ${cur?.value === '' ? 'text-[#8e8e95]' : ''}`}>{cur?.label ?? ''}</span>
        <CaretDown weight="bold" className={`size-4 shrink-0 text-gold transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {/* keeps form posts (name) and required checks working; the browser points its message at this spot */}
      <select ref={native} tabIndex={-1} aria-hidden name={name} required={required} disabled={disabled} value={v} onChange={() => {}}
        className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {open && pos ? createPortal(
        <ul ref={panel} id={listId} role="listbox" aria-label={ariaLabel ?? cur?.label}
          style={{ position: 'fixed', left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: pos.width, maxHeight: pos.max }}
          className="dropdown-panel z-[200] max-w-[min(26rem,calc(100vw-1rem))] overflow-y-auto rounded-[6px] border border-edge bg-cream p-1.5 font-sans text-ink shadow-[0_24px_50px_-12px_rgb(36_6_10/.45)]">
          {options.map((o, i) => {
            const on = o.value === v, active = i === hi;
            return (
              <li key={o.value} data-i={i} role="option" aria-selected={on} aria-disabled={o.disabled || undefined} onMouseEnter={() => setHi(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}
                className={`relative flex cursor-pointer items-center gap-3 rounded-l-[4px] py-2.5 pl-4 pr-3 transition-colors ${o.disabled ? 'cursor-not-allowed opacity-40' : ''} ${active ? 'bg-paper' : ''}`}>
                <span aria-hidden className={`absolute inset-y-2 left-1 w-[3px] rounded-full ${on ? 'bg-gold' : 'bg-transparent'}`} />
                <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{o.label}</span>
                <Check weight="bold" className={`size-4 shrink-0 text-gold ${on ? '' : 'invisible'}`} aria-hidden />
              </li>
            );
          })}
        </ul>, document.body) : null}
    </span>
  );
}
