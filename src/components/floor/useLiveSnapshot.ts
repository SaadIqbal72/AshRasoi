'use client';
import { useEffect, useState } from 'react';
import type { LiveSnapshot } from '@/types/domain';

/**
 * Keeps the live room fresh. A guest who scans a table QR code, or a new booking, shows on the map
 * within 20 seconds without reloading the page. Pauses while the tab is hidden.
 */
export function useLiveSnapshot(first: LiveSnapshot, branch?: string, everyMs = 20000) {
  const [live, setLive] = useState(first);
  useEffect(() => { setLive(first); }, [first]);
  useEffect(() => {
    let stop = false;
    const load = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch(`/api/live${branch ? `?branch=${encodeURIComponent(branch)}` : ''}`, { cache: 'no-store' });
        if (r.ok && !stop) setLive((await r.json()) as LiveSnapshot);
      } catch { /* keep the last good view */ }
    };
    const t = setInterval(load, everyMs);
    document.addEventListener('visibilitychange', load);
    return () => { stop = true; clearInterval(t); document.removeEventListener('visibilitychange', load); };
  }, [branch, everyMs]);
  return live;
}
