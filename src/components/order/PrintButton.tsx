'use client';
export function PrintButton() {
  return <button type="button" onClick={() => window.print()} className="mt-4 w-full text-center text-xs font-semibold uppercase tracking-[0.08em] hover:underline">Get the receipt</button>;
}
