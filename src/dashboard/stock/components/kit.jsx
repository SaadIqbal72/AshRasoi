'use client';
import { MagnifyingGlass, X } from '@/global/components/icons';
import { Modal } from '@/dashboard/waiter-and-cashier/components/ui';

/** Popup with the maroon header used across the dashboard's forms (Add expense, receipts). */
export function Sheet({ title, sub, icon: Icon, onClose, wide, children, footer, onSubmit }) {
  const Box = onSubmit ? 'form' : 'div';
  return (
    <Modal onClose={onClose} label={title} wide={wide}>
      <Box onSubmit={onSubmit} className="overflow-hidden rounded-[16px] bg-white">
        <div className="flex items-center gap-4 bg-[var(--color-base)] px-6 pb-6 pt-5 text-cream sm:px-7">
          {Icon ? <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-[#d92b20]"><Icon weight="fill" className="size-6" aria-hidden /></span> : null}
          <span className="min-w-0"><span className="block truncate text-xl font-bold sm:text-2xl">{title}</span>{sub ? <span className="block text-sm text-blush">{sub}</span> : null}</span>
        </div>
        <div aria-hidden className="relative h-0 border-t-2 border-dashed border-[#d92b20]/60"><span className="absolute -left-3 -top-3 size-6 rounded-full bg-[#2a0509]/70" /><span className="absolute -right-3 -top-3 size-6 rounded-full bg-[#2a0509]/70" /></div>
        <div className="max-h-[calc(100dvh-14rem)] overflow-y-auto px-6 pb-5 pt-6 [scrollbar-width:thin] sm:px-7">{children}</div>
        {footer ? <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#f0f0f2] px-6 py-4 sm:px-7">{footer}</div> : null}
      </Box>
    </Modal>
  );
}

export function SearchBox({ value, onChange, placeholder, label }) {
  return (
    <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[10px] bg-white px-3 ring-1 ring-[#e6e6e9] focus-within:ring-2 focus-within:ring-[#1f1f1f] sm:max-w-xs">
      <MagnifyingGlass className="size-4 shrink-0 text-[#8e8e95]" aria-hidden />
      <span className="sr-only">{label ?? placeholder}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-[#8e8e95]" />
      {value ? <button type="button" onClick={() => onChange('')} aria-label="Clear the search" className="grid size-6 place-items-center rounded-full text-[#8e8e95] hover:bg-[#f0f0f2]"><X className="size-3.5" /></button> : null}
    </label>
  );
}

export function ErrorNote({ children }) {
  return children ? <p role="alert" className="rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{children}</p> : null;
}

/** Number box with a unit or "Rs" stuck to it. */
export function NumberBox({ value, onChange, unit, before, label, placeholder, step = 'any', min = 0, required, disabled, className = '', id }) {
  return (
    <span className={`flex h-11 items-center gap-1.5 rounded-[10px] bg-white px-3 ring-1 ring-[#d5d5da] focus-within:ring-2 focus-within:ring-[#1f1f1f] ${disabled ? 'bg-[#f5f5f6]' : ''} ${className}`}>
      {before ? <span className="text-sm text-[#5f5f66]">{before}</span> : null}
      <input id={id} type="number" inputMode="decimal" step={step} min={min} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={placeholder} required={required} disabled={disabled}
        className="h-full w-full min-w-0 bg-transparent text-[15px] outline-none [appearance:textfield] placeholder:text-[#8e8e95] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
      {unit ? <span className="shrink-0 text-sm text-[#5f5f66]">{unit}</span> : null}
    </span>
  );
}
