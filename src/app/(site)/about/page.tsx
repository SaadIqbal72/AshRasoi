import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Fire, Plant, SealCheck } from '@phosphor-icons/react/ssr';
import { PageHero } from '@/components/ui/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Monogram } from '@/components/ui/Monogram';

export const metadata: Metadata = { title: 'About us', description: 'One clay oven in Lahore in 1998, three kitchens today. Same charcoal, same recipes.' };

const YEARS = [
  { year: '1998', title: 'The corner', text: 'One oven, four stools and a karahi that people crossed the city for.' },
  { year: '2009', title: 'The first room', text: 'We moved inside in Gulberg, and kept the kitchen open so you can still see the fire.' },
  { year: 'Today', title: 'Three kitchens', text: 'Gulberg, DHA Phase 5 and Johar Town. Same recipes, same suppliers, same welcome.' },
];
const VALUES = [
  { icon: Fire, title: 'Real charcoal', text: 'Never gas for grills, karahi or bread. You can taste the difference.' },
  { icon: Plant, title: 'Bought that morning', text: 'Vegetables and herbs come from the Lahore market before sunrise.' },
  { icon: SealCheck, title: 'Halal, always', text: 'One trusted butcher for all three kitchens.' },
];

export default function AboutPage() {
  return (
    <>
      <PageHero image="/images/pages/about-hero.jpg" imageMobile="/images/pages/about-hero-mobile.jpg" title="One clay oven," italic="three kitchens">
        <p className="mt-5 max-w-md leading-7 text-blush">Ash Rasoi started on a street corner in Lahore in 1998. We still cook the same way: charcoal, whole spices and no shortcuts.</p>
      </PageHero>
      <section aria-label="Our story in three steps" className="bg-base pb-16 lg:pb-28">
        <ol className="site-container grid gap-8 border-t border-line pt-10 sm:grid-cols-3 lg:gap-16">
          {YEARS.map((y) => (
            <li key={y.year}><p className="font-display text-[1.75rem] text-gold-light">{y.year}</p><p className="mt-2 font-semibold text-cream">{y.title}</p><p className="mt-1 text-sm leading-6 text-blush">{y.text}</p></li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="chef-title" className="bg-fade-left py-16 lg:py-28">
        <div className="site-container grid items-center gap-10 lg:grid-cols-[640px_1fr] lg:gap-20">
          <div className="relative aspect-[588/352] overflow-hidden rounded-[4px]"><Image src="/images/pages/chef.jpg" alt="Our cooks at the open kitchen" fill sizes="(min-width:1024px) 640px, 100vw" className="object-cover" /></div>
          <div className="space-y-5">
            <SectionHeading id="chef-title" title="Ustad Rafiq" italic="runs the fire" text="He lit our first oven and he still tastes every pot before service. He hires for patience, because spice needs time and charcoal does not wait." />
            <blockquote className="font-display text-2xl italic leading-snug text-gold-light">If the naan is late, I am the one who burned it.</blockquote>
          </div>
        </div>
      </section>

      <section aria-labelledby="values-title" className="relative overflow-hidden bg-base py-16 lg:py-28">
        <Monogram className="-right-32 top-10 size-[520px]" />
        <div className="site-container relative">
          <div className="grid items-end gap-10 lg:grid-cols-[1fr_500px]">
            <SectionHeading id="values-title" title="Good food" italic="needs little" />
            <div className="relative aspect-[900/640] overflow-hidden rounded-[4px] lg:aspect-[500/220]"><Image src="/images/pages/market.jpg" alt="Tomatoes and cucumber from the morning market" fill sizes="(min-width:1024px) 500px, 100vw" className="object-cover" /></div>
          </div>
          <ul className="mt-12 grid gap-10 sm:grid-cols-3 lg:gap-16">
            {VALUES.map((v) => <li key={v.title}><v.icon className="size-7 text-gold" /><p className="mt-4 font-display text-xl text-cream">{v.title}</p><p className="mt-2 text-sm leading-6 text-blush">{v.text}</p></li>)}
          </ul>
        </div>
      </section>

      <section aria-labelledby="come-title" className="bg-fade-right py-16 lg:py-28">
        <div className="site-container">
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr] lg:gap-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] lg:aspect-auto lg:h-[440px]"><Image src="/images/pages/room.jpg" alt="Lunch at DHA Phase 5" fill sizes="(min-width:1024px) 790px, 100vw" className="object-cover" /></div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] lg:aspect-auto lg:h-[440px]"><Image src="/images/pages/deck.jpg" alt="The terrace under the lights" fill sizes="(min-width:1024px) 390px, 100vw" className="object-cover object-left" /></div>
          </div>
          <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="come-title" title="Come in," italic="the room is warm" />
            <div className="flex flex-col gap-3 sm:flex-row"><Link href="/menu" className="btn btn-gold">See the menu</Link><Link href="/live-tables" className="btn btn-outline">Reserve a table</Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
