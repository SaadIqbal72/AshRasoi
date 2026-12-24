import Image from 'next/image';
import Link from 'next/link';
import { GalleryGrid } from '@/website/components/content/GalleryGrid';
import { getSiteContent } from '@/website/lib/data';
import { visiblePhotos } from '@/global/lib/data/site-content';
import { Confetti } from '@/global/components/icons';

export const metadata = { title: 'Gallery', description: 'Plates, rooms, long nights and the people who cook at Ash Rasoi.' };



export default async function GalleryPage() {
  const content = await getSiteContent();
  return (
    <>
      <section className="pt-header">
        <div className="site-container pb-20 pt-12 lg:pb-28 lg:pt-16">
          <GalleryGrid photos={visiblePhotos(content)} head={(
            <div className="max-w-xl">
              <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">Look around<span className="block italic text-gold-light">before you sit</span></h1>
              <p className="mt-4 text-blush">{content.gallery.intro}</p>
            </div>
          )} />
        </div>
      </section>
      <section aria-labelledby="next-title" className="relative isolate flex h-[420px] items-center overflow-hidden lg:h-[480px]">
        <Image src="/images/pages/weddings.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(74_10_16/.85)_0%,rgb(74_10_16/.35)_60%),linear-gradient(180deg,var(--color-base)_0%,transparent_25%,transparent_75%,var(--color-base)_100%)]" />
        <div className="site-container">
          <h2 id="next-title" className="font-display text-[2.25rem] leading-[1.1] text-cream lg:text-[3rem]">Your photo<span className="block italic text-gold-light">could be next</span></h2>
          <Link href="/events" className="btn btn-gold mt-6"><Confetti className="size-4" />Plan an event</Link>
        </div>
      </section>
    </>
  );
}
