import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

type Tone = 'dark' | 'paper';
type Base = { label: string; icon: ReactNode; tone?: Tone; error?: string; hint?: string; className?: string; trailing?: ReactNode };

const shell = (tone: Tone, error?: string) =>
  `group flex items-start gap-3 rounded-[4px] border p-2.5 pr-3 transition-colors focus-within:border-gold ${
    tone === 'paper' ? 'border-edge bg-white/70' : 'border-line bg-rail/70'} ${error ? (tone === 'paper' ? 'border-live!' : 'border-rose!') : ''}`;
const iconBox = (tone: Tone) =>
  `grid size-10 shrink-0 place-items-center rounded-[2px] transition-colors group-focus-within:bg-gold group-focus-within:text-ink ${
    tone === 'paper' ? 'bg-paper text-ink' : 'bg-raise text-gold'}`;
const labelCls = (tone: Tone) => `block text-[0.6875rem] ${tone === 'paper' ? 'text-sub' : 'text-mute'}`;
const inputCls = (tone: Tone) => `mt-0.5 w-full bg-transparent text-[0.9375rem] font-medium outline-none ${tone === 'paper' ? 'text-ink placeholder:text-sub/60' : 'text-cream placeholder:text-mute/70'}`;

function Wrap({ label, icon, tone = 'dark', error, hint, className = '', trailing, id, children }: Base & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <div className={shell(tone, error)}>
        <span className={iconBox(tone)} aria-hidden>{icon}</span>
        <label htmlFor={id} className="min-w-0 flex-1 pt-0.5">
          <span className={labelCls(tone)}>{label}</span>
          {children}
        </label>
        {trailing}
      </div>
      {error ? <p id={`${id}-error`} className={`mt-1.5 text-xs ${tone === 'paper' ? 'text-live' : 'text-rose'}`}>{error}</p> : hint ? <p className={`mt-1.5 text-xs ${tone === 'paper' ? 'text-sub' : 'text-mute'}`}>{hint}</p> : null}
    </div>
  );
}

export function Field({ label, icon, tone = 'dark', error, hint, className, trailing, id, ...rest }: Base & InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  return (
    <Wrap {...{ label, icon, tone, error, hint, className, trailing, id }}>
      <input id={id} aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined} className={inputCls(tone)} {...rest} />
    </Wrap>
  );
}

export function AreaField({ label, icon, tone = 'dark', error, hint, className, id, ...rest }: Base & TextareaHTMLAttributes<HTMLTextAreaElement> & { id: string }) {
  return (
    <Wrap {...{ label, icon, tone, error, hint, className, id }}>
      <textarea id={id} rows={2} className={`${inputCls(tone)} resize-none`} {...rest} />
    </Wrap>
  );
}

export function SelectField({ label, icon, tone = 'dark', error, hint, className, id, children, ...rest }: Base & SelectHTMLAttributes<HTMLSelectElement> & { id: string }) {
  return (
    <Wrap {...{ label, icon, tone, error, hint, className, id }}>
      <select id={id} className={`${inputCls(tone)} appearance-none [&>option]:bg-base`} {...rest}>{children}</select>
    </Wrap>
  );
}
