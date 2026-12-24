import { Armchair } from '@/global/components/icons';
import { ArtPhoto } from '@/global/components/ArtPhoto';
import Link from 'next/link';

export function FinalCall({ phone }) {
  return (
    <section aria-labelledby="cta-title" className="relative grid h-[460px] place-items-center overflow-hidden bg-base lg:h-[520px]">
      <ArtPhoto image="/images/places/final-call.jpg" imageMobile="/images/places/final-call-mobile.jpg" className="object-cover" />
      <div className="relative flex max-w-xl flex-col items-center gap-6 px-5 text-center">
        <h2 id="cta-title" className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">Your table is<span className="block italic text-gold-light">already warm</span></h2>
        <p className="text-[1rem] text-blush lg:text-lg">Pick it on the live map. We hold it for 15 minutes.</p>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:gap-4">
          <Link href="/live-tables" className="btn btn-gold"><Armchair className="size-4" />Reserve a table</Link>
          <a href={`tel:${phone.replace(/\s/g, '')}`} className="btn btn-outline">Call {phone}</a>
        </div>
      </div>
    </section>
  );
}
