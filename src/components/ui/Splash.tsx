'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { MonogramLoader } from './Loader';

/**
 * Full-screen monogram while the website opens for the first time in this visit.
 * It is in the first HTML, so it shows before anything else, and it fades out once the page has loaded.
 */
export function Splash() {
  // the RestoraOS dashboard has its own look, so the Ash Rasoi splash is not shown there
  const staff = usePathname()?.startsWith('/dashboard') ?? false;
  const [state, setState] = useState<'show' | 'leaving' | 'gone'>('show');
  useEffect(() => {
    let seen = false;
    try { seen = sessionStorage.getItem('ash-splash') === '1'; sessionStorage.setItem('ash-splash', '1'); } catch { /* ignore */ }
    if (seen) { setState('gone'); return; }
    const started = performance.now();
    const finish = () => {
      const wait = Math.max(0, 900 - (performance.now() - started));
      setTimeout(() => { setState('leaving'); setTimeout(() => setState('gone'), 450); }, wait);
    };
    if (document.readyState === 'complete') finish(); else window.addEventListener('load', finish, { once: true });
    return () => window.removeEventListener('load', finish);
  }, []);
  useEffect(() => { if (state === 'gone') window.dispatchEvent(new Event('ash-splash-done')); }, [state]);
  if (state === 'gone' || staff) return null;
  return (
    <div aria-hidden={state === 'leaving'} className={`splash fixed inset-0 z-[200] grid place-items-center bg-base transition-opacity duration-[450ms] ${state === 'leaving' ? 'opacity-0' : 'opacity-100'}`}>
      <MonogramLoader label="Opening Ash Rasoi" size={84} />
    </div>
  );
}

/** For other parts that should wait until the splash is gone. */
export function onSplashDone(cb: () => void) {
  const gone = () => !document.querySelector('.splash');
  if (gone()) { cb(); return () => {}; }
  const h = () => cb();
  window.addEventListener('ash-splash-done', h, { once: true });
  return () => window.removeEventListener('ash-splash-done', h);
}
