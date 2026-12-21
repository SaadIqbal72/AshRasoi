import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { GalleryGrid, type Photo } from '@/components/content/GalleryGrid';

export const metadata: Metadata = { title: 'Gallery', description: 'Plates, rooms, long nights and the people who cook at Ash Rasoi.' };

const PHOTOS: Photo[] = [
  { src: '/images/menu/karahi.jpg', alt: 'Karahi, straight from the fire', tag: 'Food', ratio: 0.78 },
  { src: '/images/places/main-hall.jpg', alt: 'Main hall, Gulberg', tag: 'Rooms', ratio: 1.47 },
  { src: '/images/menu/burger.jpg', alt: 'Ash chicken burger', tag: 'Food', ratio: 1.29 },
  { src: '/images/pages/room.jpg', alt: 'Lunch in DHA Phase 5', tag: 'Rooms', ratio: 1.38 },
  { src: '/images/menu/biryani.jpg', alt: 'Sindhi biryani', tag: 'Food', ratio: 0.8 },
  { src: '/images/pages/chef.jpg', alt: 'The open kitchen', tag: 'Kitchen', ratio: 1.47 },
  { src: '/images/menu/steak.jpg', alt: 'Grilled beef steak', tag: 'Food', ratio: 1.47 },
  { src: '/images/pages/private.jpg', alt: 'A winter wedding table', tag: 'Events', ratio: 1.27 },
  { src: '/images/menu/jamun.jpg', alt: 'Gulab jamun', tag: 'Food', ratio: 1.47 },
  { src: '/images/pages/weddings.jpg', alt: 'The long hall, set for a wedding', tag: 'Events', ratio: 1.56 },
  { src: '/images/pages/market.jpg', alt: 'From the morning market', tag: 'Kitchen', ratio: 1.4 },
  { src: '/images/menu/naan.jpg', alt: 'Roghni naan', tag: 'Food', ratio: 2.06 },
];

export default function GalleryPage() {
  return (
    <>
      <section className="pt-header">
        <div className="site-container pb-20 pt-12 lg:pb-28 lg:pt-16">
          <div className="mx-auto max-w-xl text-center">
            <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">Look around<span className="block italic text-gold-light">before you sit</span></h1>
            <p className="mt-4 text-blush">Plates, rooms, long nights and the people who cook.</p>
          </div>
          <div className="mt-8"><GalleryGrid photos={PHOTOS} /></div>
        </div>
      </section>
      <section aria-labelledby="next-title" className="relative isolate flex h-[420px] items-center overflow-hidden lg:h-[480px]">
        <Image src="/images/pages/weddings.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(74_10_16/.85)_0%,rgb(74_10_16/.35)_60%),linear-gradient(180deg,var(--color-base)_0%,transparent_25%,transparent_75%,var(--color-base)_100%)]" />
        <div className="site-container">
          <h2 id="next-title" className="font-display text-[2.25rem] leading-[1.1] text-cream lg:text-[3rem]">Your photo<span className="block italic text-gold-light">could be next</span></h2>
          <Link href="/events" className="btn btn-gold mt-6">Plan an event</Link>
        </div>
      </section>
    </>
  );
}
