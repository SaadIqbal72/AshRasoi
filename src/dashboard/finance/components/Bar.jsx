'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CalendarBlank, CaretDown, Download } from '@/global/components/icons';
import { barGhost } from '@/dashboard/ai/components/bits';

/** The period button in the top bar: a short list of links. options: [[href, label, current]] */
export function Period({ label, options }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const k = (e) => { if (e.key === 'Escape') setOpen(false); };
    const c = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', k); document.addEventListener('mousedown', c);
    return () => { document.removeEventListener('keydown', k); document.removeEventListener('mousedown', c); };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)} className={barGhost}><CalendarBlank className="size-4" aria-hidden />{label}<CaretDown className="size-3.5" aria-hidden /></button>
      {open ? (
        <ul className="absolute right-0 z-40 mt-1 max-h-80 w-52 overflow-y-auto rounded-[8px] bg-white p-1 text-sm text-[#1f1f1f] shadow-lg ring-1 ring-[#e6e6e9]">
          {options.map(([href, l, on]) => (
            <li key={href}><Link href={href} onClick={() => setOpen(false)} aria-current={on ? 'true' : undefined} className={`block rounded-[6px] px-3 py-2 hover:bg-[#f5f5f6] ${on ? 'font-semibold text-[#b82118]' : ''}`}>{l}</Link></li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Downloads the table on screen as a spreadsheet file (CSV). rows: [[header…], [cell…], …] */
export function Export({ rows, name }) {
  const csv = () => {
    const text = rows.map((r) => r.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' })), download: `${name}.csv` });
    a.click(); URL.revokeObjectURL(a.href);
  };
  return <button type="button" onClick={csv} className={barGhost}><Download className="size-4" aria-hidden />Export</button>;
}
