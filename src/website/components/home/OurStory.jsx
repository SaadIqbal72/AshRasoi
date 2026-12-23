import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/ssr';
import { SectionHeading } from '@/website/components/ui/SectionHeading';

export function OurStory() {
  return (
    <section aria-labelledby="story-title" className="bg-base py-16 lg:py-28">
      <div className="site-container grid items-center gap-10 lg:grid-cols-[640px_1fr] lg:gap-20">
        <div className="relative h-[300px] lg:h-[640px]">
          <div className="relative h-full overflow-hidden rounded-[4px] lg:h-[560px]">
            <Image src="/images/places/main-hall.jpg" alt="The main hall at Ash Rasoi, Gulberg" fill sizes="(min-width: 1024px) 640px, 100vw" className="object-cover" />
          </div>
          <div className="absolute bottom-0 right-0 hidden h-[200px] w-[280px] overflow-hidden rounded-[4px] border-4 border-base lg:block">
            <Image src="/images/dishes/naan.jpg" alt="Roghni naan from the tandoor" fill sizes="280px" className="object-cover" />
          </div>
        </div>
        <div className="space-y-6">
          <SectionHeading id="story-title" title="The fire has been" italic="burning since 1998"
            text="It started with one clay oven on a street corner in Lahore. The recipes have not changed. The room has, the welcome has not." />
          <p className="font-display text-2xl italic leading-snug text-gold-light">Good ash means a good fire. That is where our name comes from.</p>
          <Link href="/about" className="link-caps">Read our story <ArrowRight className="size-4" /></Link>
        </div>
      </div>
    </section>
  );
}
