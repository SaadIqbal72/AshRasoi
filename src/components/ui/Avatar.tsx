'use client';
import { useState } from 'react';

/** First letters of the first and last name, like "TU" for Test User. Emails use the part before the @. */
export function initials(name: string) {
  const words = name.split('@')[0].split(/[\s._-]+/).filter(Boolean);
  if (!words.length) return '?';
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2)).toUpperCase();
}

/** The guest's photo. With no photo, or if it fails to load, a gold circle with their initials. */
export function Avatar({ name, src, size = 32, className = '' }: { name: string; src?: string; size?: number; className?: string }) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size, fontSize: Math.round(size * 0.4) };
  if (src && !broken) {
    // eslint-disable-next-line @next/next/no-img-element -- photos come from Google and other sign-in providers
    return <img src={src} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setBroken(true)} style={style} className={`shrink-0 rounded-full object-cover ring-1 ring-gold/60 ${className}`} />;
  }
  return <span aria-hidden style={style} className={`grid shrink-0 place-items-center rounded-full bg-gold font-semibold leading-none text-ink ring-1 ring-gold/60 ${className}`}>{initials(name)}</span>;
}
