'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BellSimple, Cube, X } from '@phosphor-icons/react';
import { onSplashDone } from './Splash';

const KEY = 'ash-welcome-v1';

/** Shown once to new visitors: what Bell (the AI agent) and the live view can do. */
export function WelcomeModal({ tablesFree }: { tablesFree: number }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let seen = false;
    try { seen = localStorage.getItem(KEY) === '1'; } catch { seen = true; }
    if (seen) return;
    let t: ReturnType<typeof setTimeout>;
    const stop = onSplashDone(() => { t = setTimeout(() => setOpen(true), 500); });
    return () => { stop(); clearTimeout(t); };
  }, []);

  useEffect(() => {
    if (!open) return;
    box.current?.focus();
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open]);

  const close = () => { setOpen(false); try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ } };
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[150] grid place-items-end p-0 sm:place-items-center sm:p-6">
      <button type="button" aria-label="Close" onClick={close} className="absolute inset-0 bg-night/75 backdrop-blur-[2px]" />
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="welcome-title"
        className="receipt relative w-full max-w-[560px] px-6 pb-7 pt-6 outline-none sm:px-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-sub">Ash Rasoi, Gulberg</p>
            <h2 id="welcome-title" className="font-display text-[2rem] leading-tight">Two things<span className="block italic text-base-ink">no one else has</span></h2>
          </div>
          <button type="button" onClick={close} aria-label="Close" className="grid size-11 shrink-0 place-items-center rounded-full bg-paper hover:bg-edge"><X className="size-5" /></button>
        </div>
        <div className="receipt-rule my-5" />
        <ul className="space-y-4">
          <li className="flex gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gold text-ink"><BellSimple weight="fill" className="size-6" /></span>
            <div>
              <p className="font-semibold">Bell, our AI agent</p>
              <p className="mt-0.5 text-sm text-sub">Write what you want in English or Urdu. Bell books tables, takes food orders and tracks them. Sign in first so it can book for you.</p>
            </div>
          </li>
          <li className="flex gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-gold"><Cube weight="fill" className="size-6" /></span>
            <div>
              <p className="font-semibold">The room, live in 3D</p>
              <p className="mt-0.5 text-sm text-sub">See which tables are free right now, turn and zoom the map, then pick yours. {tablesFree} tables are free at the moment.</p>
            </div>
          </li>
        </ul>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link href="/chat" onClick={close} className="btn btn-maroon">Chat with Bell</Link>
          <Link href="/live-tables" onClick={close} className="btn border border-ink text-ink hover:bg-paper">See live tables <ArrowRight className="size-4" /></Link>
        </div>
        <button type="button" onClick={close} className="mt-4 w-full py-2 text-center text-xs font-semibold uppercase tracking-[0.08em] text-sub hover:text-ink">Maybe later</button>
      </div>
    </div>
  );
}
