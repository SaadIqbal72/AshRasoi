import Link from 'next/link';
import { FlameMark } from '@/global/components/Logo';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-base px-5 text-center">
      <div className="space-y-6">
        <FlameMark className="mx-auto size-14 text-gold" />
        <h1 className="font-display text-5xl text-cream">We could not find<span className="block italic text-gold-light">that page</span></h1>
        <p className="mx-auto max-w-sm text-blush">The link may be old, or the dish is no longer on the menu.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-gold">Back to home</Link>
          <Link href="/menu" className="btn btn-outline">See the menu</Link>
        </div>
      </div>
    </main>
  );
}
