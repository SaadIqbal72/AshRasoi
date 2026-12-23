import Link from 'next/link';
import { FlameMark } from '@/global/components/Logo';

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-base px-5 text-center">
      <div className="space-y-6">
        <FlameMark className="mx-auto size-14 text-gold" />
        <h1 className="font-display text-5xl text-cream">This page is<span className="block italic text-gold-light">still in the oven</span></h1>
        <p className="text-blush">We are building it next. The home page and the live map are ready.</p>
        <Link href="/" className="btn btn-gold">Back to home</Link>
      </div>
    </main>
  );
}
