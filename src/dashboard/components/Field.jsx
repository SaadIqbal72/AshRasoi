'use client';
import { useId, useState } from 'react';
import { Eye, EyeSlash, WarningCircle } from '@/global/components/icons';
import { Select } from './Select';

/**
 * One input on the receipt: label, icon, the box, and a plain error under it.
 * Pass `password` for the eye button that shows or hides the password.
 */
export function Field({ label, name, icon: Icon, error, password, className = '', hint, onChange, value, defaultValue, inputMode, ...rest }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const err = error ? `${id}-err` : undefined, help = hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-dash-ink">{label}</label>
      <div className={`flex h-12 items-center gap-3 rounded-[10px] px-4 transition-colors focus-within:bg-white ${error ? 'bg-dash-tint ring-2 ring-dash-red' : 'bg-dash-canvas ring-1 ring-dash-line focus-within:ring-2 focus-within:ring-dash-ink'}`}>
        {Icon ? <Icon className={`size-5 shrink-0 ${error ? 'text-dash-red-dark' : 'text-dash-sub'}`} aria-hidden /> : null}
        <input id={id} name={name} type={password && !show ? 'password' : rest.type ?? 'text'} aria-invalid={error ? true : undefined} aria-describedby={[err, help].filter(Boolean).join(' ') || undefined}
          value={value} defaultValue={defaultValue} onChange={onChange} inputMode={inputMode}
          className="h-full min-w-0 flex-1 bg-transparent text-[1rem] text-dash-ink outline-none placeholder:text-dash-mute" {...rest} />
        {password ? (
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="-mr-1 grid size-8 place-items-center rounded-full text-dash-sub hover:bg-dash-line/60 hover:text-dash-ink">
            {show ? <EyeSlash className="size-5" /> : <Eye className="size-5" />}
          </button>
        ) : null}
      </div>
      {error ? <p id={err} className="mt-2 flex items-center gap-1 text-xs font-medium text-dash-red-dark"><WarningCircle weight="fill" className="size-4 shrink-0" />{error}</p> : null}
      {hint && !error ? <p id={help} className="mt-2 text-xs text-dash-sub">{hint}</p> : null}
    </div>
  );
}

/** A dropdown on the receipt, styled like Field. options: [[value, label], ...] */
export function SelectField({ label, name, icon: Icon, error, hint, options, defaultValue, className = '', ...rest }) {
  const id = useId();
  const err = error ? `${id}-err` : undefined, help = hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-dash-ink">{label}</label>
      <div className={`relative flex h-12 items-center gap-3 rounded-[10px] px-4 transition-colors focus-within:bg-white ${error ? 'bg-dash-tint ring-2 ring-dash-red' : 'bg-dash-canvas ring-1 ring-dash-line focus-within:ring-2 focus-within:ring-dash-ink'}`}>
        {Icon ? <Icon className={`size-5 shrink-0 ${error ? 'text-dash-red-dark' : 'text-dash-sub'}`} aria-hidden /> : null}
        <Select bare id={id} name={name} defaultValue={defaultValue} aria-invalid={error ? true : undefined} aria-describedby={[err, help].filter(Boolean).join(' ') || undefined} {...rest}>
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </div>
      {error ? <p id={err} className="mt-2 flex items-center gap-1 text-xs font-medium text-dash-red-dark"><WarningCircle weight="fill" className="size-4 shrink-0" />{error}</p> : null}
      {hint && !error ? <p id={help} className="mt-2 text-xs text-dash-sub">{hint}</p> : null}
    </div>
  );
}

export function Checkbox({ name, label, defaultChecked, error, children }) {
  return (
    <div>
      <label className="flex cursor-pointer items-center gap-3 text-sm text-dash-ink">
        <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
        <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-[4px] border border-dash-edge bg-white peer-checked:border-dash-red peer-checked:bg-dash-red peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-dash-red [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100">
          <svg viewBox="0 0 16 16" className="size-3.5 text-white" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 8.5l3 3 6-7" /></svg>
        </span>
        <span>{label ?? children}</span>
      </label>
      {error ? <p className="ml-8 mt-1 text-xs font-medium text-dash-red-dark">{error}</p> : null}
    </div>
  );
}

/** Red or white button; shows "One moment…" while the form is sending. */
export function Button({ children, variant = 'red', icon: Icon, lead: Lead, pending, className = '', ...rest }) {
  const look = variant === 'red'
    ? 'bg-dash-red text-white hover:bg-dash-red-dark active:bg-dash-red-press disabled:bg-dash-red/60'
    : 'border border-dash-edge bg-white text-dash-ink hover:bg-dash-canvas active:bg-dash-line disabled:text-dash-mute';
  return (
    <button type="submit" disabled={pending || rest.disabled} {...rest} className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] px-4 text-[1rem] font-semibold transition-colors disabled:cursor-not-allowed ${look} ${className}`}>
      {Lead ? <Lead className="size-5" aria-hidden /> : null}
      {pending ? 'One moment…' : children}
      {Icon && !pending ? <Icon className="size-5" aria-hidden /> : null}
    </button>
  );
}

export function Note({ children, tone = 'red', icon: Icon = WarningCircle }) {
  const look = tone === 'red' ? 'bg-dash-tint text-dash-red-dark' : tone === 'green' ? 'bg-dash-green-tint text-dash-green' : 'bg-dash-canvas text-dash-sub';
  return <p role={tone === 'red' ? 'alert' : 'status'} className={`mb-5 flex items-start gap-3 rounded-[10px] px-4 py-3 text-sm font-medium ${look}`}><Icon weight="fill" className="mt-px size-5 shrink-0" /><span>{children}</span></p>;
}

/** Account → Restaurant → Print table cards. */
export function Steps({ at }) {
  const list = ['Account', 'Restaurant', 'Print table cards'];
  return (
    <ol className="mb-6 space-y-2" aria-label="Sign up steps">
      {list.map((s, i) => {
        const done = i < at, now = i === at;
        return (
          <li key={s} aria-current={now ? 'step' : undefined} className="flex items-center gap-3 text-sm">
            <span aria-hidden className={`grid size-5 place-items-center rounded-full ${done ? 'bg-dash-green text-white' : now ? 'bg-dash-red text-white' : 'border-2 border-dash-mute'}`}>
              {done ? <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M3.5 8.5l3 3 6-7" /></svg> : now ? <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h8M9 5l3 3-3 3" /></svg> : null}
            </span>
            <span className={`flex-1 ${now ? 'font-semibold text-dash-ink' : 'text-dash-sub'}`}>{s}</span>
            <span className={`text-xs font-medium ${done ? 'text-dash-green' : now ? 'text-dash-red-dark' : 'text-dash-sub'}`}>{done ? 'Done' : now ? 'Now' : 'Next'}</span>
          </li>
        );
      })}
    </ol>
  );
}
