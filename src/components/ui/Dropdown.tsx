'use client';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CaretDown, Check } from '@phosphor-icons/react';

export type DropdownOption = { value: string; label: string; note?: string; badge?: ReactNode; icon?: ReactNode; disabled?: boolean };

type Props = {
  label: string; icon?: ReactNode; options: DropdownOption[]; value?: string; defaultValue?: string; onChange?: (v: string) => void;
  name?: string; id?: string; tone?: 'dark' | 'paper'; compact?: boolean; className?: string; disabled?: boolean; error?: string;
  /** "field" looks like the other form boxes; "bar" is the small version in the booking bar */
  variant?: 'field' | 'bar';
};

/** A styled dropdown that works with mouse, touch and keyboard (arrows, Enter, Escape, type to jump). */
export function Dropdown({ label, icon, options, value, defaultValue, onChange, name, id, tone = 'dark', className = '', disabled, error, variant = 'field' }: Props) {
  const auto = useId();
  const listId = `${id ?? auto}-list`;
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value ?? '');
  const v = value ?? own;
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const cur = options.find((o) => o.value === v) ?? options[0];
  const paper = tone === 'paper';

  useEffect(() => {
    if (!open) return;
    setHi(Math.max(0, options.findIndex((o) => o.value === v)));
    const out = (e: MouseEvent | TouchEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', out); document.addEventListener('touchstart', out);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('touchstart', out); };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (o: DropdownOption) => { if (o.disabled) return; if (value === undefined) setOwn(o.value); onChange?.(o.value); setOpen(false); btn.current?.focus(); };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); return; }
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

  const trigger = variant === 'bar'
    ? `flex w-full items-center gap-2 text-left text-[1rem] font-semibold text-cream disabled:opacity-50`
    : `group flex w-full items-center gap-3 rounded-[4px] border p-2.5 pr-3 text-left transition-colors disabled:opacity-50 ${open ? 'border-gold' : paper ? 'border-edge bg-white/70 hover:border-gold' : 'border-line bg-rail/70 hover:border-gold'} ${error ? (paper ? 'border-live!' : 'border-rose!') : ''}`;

  return (
    <div ref={box} className={`relative ${className}`} onKeyDown={key}>
      {name ? <input type="hidden" name={name} value={v} /> : null}
      <button ref={btn} id={id} type="button" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-label={`${label}: ${cur?.label ?? ''}`}
        onClick={() => setOpen((o) => !o)} className={trigger}>
        {variant === 'field' && icon ? <span className={`grid size-10 shrink-0 place-items-center rounded-[2px] transition-colors ${open ? 'bg-gold text-ink' : paper ? 'bg-paper text-ink' : 'bg-raise text-gold'}`}>{icon}</span> : null}
        <span className="min-w-0 flex-1">
          {variant === 'field' ? <span className={`block text-[0.6875rem] ${paper ? 'text-sub' : 'text-mute'}`}>{label}</span> : null}
          <span className={`block truncate ${variant === 'field' ? `mt-0.5 text-[0.9375rem] font-medium ${paper ? 'text-ink' : 'text-cream'}` : ''}`}>{cur?.label}</span>
        </span>
        <CaretDown weight="bold" className={`size-4 shrink-0 text-gold transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <ul id={listId} role="listbox" aria-label={label}
          className={`dropdown-panel absolute left-0 top-full z-50 mt-2 max-h-72 min-w-full overflow-y-auto rounded-[6px] border p-1.5 shadow-[0_24px_50px_-12px_rgb(0_0_0/.7)] ${paper ? 'border-edge bg-cream' : 'border-gold/60 bg-[#2f080d]'} ${variant === 'bar' ? 'w-56' : ''}`}>
          {options.map((o, i) => {
            const on = o.value === v, active = i === hi;
            return (
              <li key={o.value} role="option" aria-selected={on} aria-disabled={o.disabled || undefined} onMouseEnter={() => setHi(i)} onClick={() => pick(o)}
                className={`relative flex items-center gap-3 rounded-[4px] py-2.5 pl-4 pr-3 transition-colors ${o.disabled ? 'opacity-40' : ''}
                  ${active ? (paper ? 'bg-paper' : 'bg-raise') : ''}`}>
                <span aria-hidden className={`absolute inset-y-2 left-1 w-[3px] rounded-full ${on ? 'bg-gold' : 'bg-transparent'}`} />
                {o.icon ? <span className={`grid size-8 shrink-0 place-items-center rounded-full ${on ? 'bg-gold text-ink' : paper ? 'bg-paper text-ink' : 'bg-raise text-gold'}`}>{o.icon}</span> : null}
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-semibold ${on ? 'text-gold' : paper ? 'text-ink' : 'text-cream'} ${paper && on ? '!text-ink' : ''}`}>{o.label}</span>
                  {o.note ? <span className={`block truncate text-xs ${paper ? 'text-sub' : 'text-blush'}`}>{o.note}</span> : null}
                </span>
                {o.badge}
                <Check weight="bold" className={`size-4 shrink-0 text-gold ${on ? '' : 'invisible'}`} />
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
