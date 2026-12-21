'use client';
import { useState, type InputHTMLAttributes } from 'react';
import { Phone } from '@phosphor-icons/react';
import { Field } from './Field';

/** Turns what the guest types into 0300 555 0164. +92 300... becomes 0300... */
export function formatPakPhone(raw: string) {
  let d = raw.replace(/\D/g, '');
  // Someone typing +92 one key at a time: keep the plus until the number starts.
  if (raw.trim().startsWith('+')) {
    if (d.length <= 2 && '92'.startsWith(d)) return '+' + d;
    if (d.startsWith('92')) d = d.slice(2);
  } else if (d.startsWith('92') && d.length > 10) d = d.slice(2);
  if (d && !d.startsWith('0')) d = '0' + d;
  d = d.slice(0, 11);
  return [d.slice(0, 4), d.slice(4, 7), d.slice(7)].filter(Boolean).join(' ');
}

export const PHONE_HINT = 'Format: 03XX XXX XXXX, 11 digits';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'defaultValue'> & {
  id: string; label?: string; tone?: 'dark' | 'paper'; error?: string; className?: string;
  value?: string; onChange?: (v: string) => void; defaultValue?: string; hint?: string;
};

/** Phone box used on every form: formats while typing and shows the format below. */
export function PhoneField({ id, label = 'Phone', tone, error, className, value, onChange, defaultValue = '', hint = PHONE_HINT, ...rest }: Props) {
  const [own, setOwn] = useState(formatPakPhone(defaultValue));
  const v = value !== undefined ? formatPakPhone(value) : own;
  return (
    <Field id={id} label={label} tone={tone} error={error} className={className} hint={hint}
      icon={<Phone className="size-5" />} type="tel" inputMode="numeric" autoComplete="tel" placeholder="0300 555 0164" maxLength={14}
      value={v} onChange={(e) => { const f = formatPakPhone(e.target.value); if (onChange) onChange(f); else setOwn(f); }} {...rest} />
  );
}
