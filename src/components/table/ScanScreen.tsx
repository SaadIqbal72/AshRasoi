'use client';
import { FlameMark } from '@/components/ui/Logo';

/** Full screen message while the table opens, or when the code does not work. */
export function ScanScreen({ title, text, loading, onRetry }: { title: string; text: string; loading?: boolean; onRetry?: () => void }) {
  return (
    <main className="bg-fade-right grid min-h-dvh place-items-center px-6 text-center">
      <div className="max-w-xs">
        <FlameMark className={`mx-auto size-14 text-gold ${loading ? 'animate-pulse' : ''}`} />
        <p className="mt-3 font-display text-xl text-cream">Ash Rasoi</p>
        <h1 className="mt-8 font-display text-[1.75rem] leading-tight text-cream">{title}</h1>
        <p role={loading ? 'status' : 'alert'} className="mt-3 text-sm text-blush">{text}</p>
        {onRetry ? <button type="button" onClick={onRetry} className="btn btn-gold mt-8 w-full">Try again</button> : null}
      </div>
    </main>
  );
}
