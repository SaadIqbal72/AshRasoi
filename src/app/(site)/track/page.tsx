import type { Metadata } from 'next';
import { TrackForm } from '@/components/order/TrackForm';

export const metadata: Metadata = { title: 'Track your order' };

export default function TrackPage() {
  return (
    <section className="pt-header bg-fade-right">
      <div className="site-container grid gap-10 pb-24 pt-12 lg:grid-cols-[1fr_440px] lg:items-center lg:pb-32 lg:pt-20">
        <div className="max-w-md">
          <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">Where is<span className="block italic text-gold-light">my dinner?</span></h1>
          <p className="mt-5 leading-7 text-blush">Add the order number from your message and the phone you ordered with. Try A 1287 and 0300 555 0164.</p>
        </div>
        <div className="rounded-[4px] border border-line bg-deep/60 p-6"><TrackForm /></div>
      </div>
    </section>
  );
}
