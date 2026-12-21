'use client';
import type { ReactNode } from 'react';

/** A row of single-choice chips (radio group). */
export function Chips<T extends string>({ label, options, value, onChange, tone = 'dark', name }: {
  label: string; name?: string; options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; tone?: 'dark' | 'paper';
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}
          className={`chip ${tone === 'paper' ? 'chip-paper' : ''}`}>{o.label}</button>
      ))}
      {name ? <input type="hidden" name={name} value={value} /> : null}
    </div>
  );
}

/** A large selectable card with an icon, title, text and a radio circle. */
export function RadioCard({ checked, onSelect, icon, title, text, className = '' }: {
  checked: boolean; onSelect: () => void; icon: ReactNode; title: string; text?: ReactNode; className?: string;
}) {
  return (
    <button type="button" role="radio" aria-checked={checked} onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-[4px] border p-3 text-left transition-colors ${checked ? 'border-gold bg-raise' : 'border-line bg-rail/60 hover:border-mute'} ${className}`}>
      <span className={`grid size-10 shrink-0 place-items-center rounded-[2px] ${checked ? 'bg-gold text-ink' : 'bg-raise text-gold'}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-cream">{title}</span>
        {text ? <span className="block text-xs text-blush">{text}</span> : null}
      </span>
      <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-full border ${checked ? 'border-gold' : 'border-mute'}`}>
        {checked ? <span className="size-2.5 rounded-full bg-gold" /> : null}
      </span>
    </button>
  );
}
