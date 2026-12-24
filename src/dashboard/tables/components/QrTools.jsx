'use client';
import { Printer } from '@/global/components/icons';
import { barRed } from '@/dashboard/ai/components/bits';

/** Prints the QR sheet: only the codes go on paper, one floor after another. */
export function PrintQrButton() {
  return <button type="button" onClick={() => window.print()} className={barRed}><Printer weight="bold" className="size-4" aria-hidden /><span className="hidden sm:inline">Print codes</span></button>;
}
