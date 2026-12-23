'use client';
import { useLinkStatus } from 'next/link';

/**
 * Put inside a <Link>. While that link's page is on its way: the gold bar along the top of the screen,
 * and a small spinner at the end of the menu row (always rendered, only its opacity changes, so no shift).
 */
export function NavPending({ spinner = true }) {
  const { pending } = useLinkStatus();
  return (
    <>
      {pending ? <span className="dash-progress" aria-hidden /> : null}
      {spinner ? <span aria-hidden className={`pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 animate-spin rounded-full border-2 border-current border-r-transparent transition-opacity duration-150 ${pending ? 'opacity-70' : 'opacity-0'}`} /> : null}
    </>
  );
}

/** The same bar for a navigation started from code (router.push inside startTransition). */
export function ProgressBar({ on }) {
  return on ? <span className="dash-progress" aria-hidden /> : null;
}
