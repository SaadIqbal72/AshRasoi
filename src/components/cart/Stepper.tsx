'use client';
import { Minus, Plus } from '@phosphor-icons/react';

/** Small gold − 1 + control. */
export function Stepper({ value, onChange, label, min = 0, max = 20, tone = 'gold' }: { value: number; onChange: (v: number) => void; label: string; min?: number; max?: number; tone?: 'gold' | 'line' }) {
  const box = tone === 'gold' ? 'bg-gold-light text-ink' : 'border border-line text-cream';
  return (
    <div className={`inline-flex h-9 items-center rounded-[2px] ${box}`}>
      <button type="button" aria-label={`Less ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className="grid h-full w-8 place-items-center disabled:opacity-40"><Minus className="size-3.5" /></button>
      <span aria-live="polite" className="min-w-5 text-center text-sm font-semibold">{value}</span>
      <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className="grid h-full w-8 place-items-center disabled:opacity-40"><Plus className="size-3.5" /></button>
    </div>
  );
}
