import type { Metadata } from 'next';
import Image from 'next/image';
import { Check, Phone } from '@phosphor-icons/react/ssr';
import { PageHero } from '@/components/ui/PageHero';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { EventForm } from '@/components/content/EventForm';
import { getChrome } from '@/lib/data';

export const metadata: Metadata = { title: 'Events', description: 'Weddings, birthdays, private dinners and catering, from twelve cousins to a hundred and eighty guests.' };

const PACKS = [
  { title: 'Weddings', size: 'Up to 180', text: 'The whole hall, your own menu and a kitchen that stays until the last guest.', image: '/images/pages/weddings.jpg', wide: true },
  { title: 'Private dinners', size: '12 to 40', text: 'A closed side of the room with one long table and one waiter.', image: '/images/pages/private.jpg' },
  { title: 'Birthdays', size: '10 to 60', text: 'The terrace under the lights. Bring the cake, we bring the candles.', image: '/images/pages/deck.jpg' },
  { title: 'Company lunches', size: '20 to 90', text: 'Set menus, one bill and a start time we keep.', image: '/images/pages/room.jpg', wide: true },
];

export default async function EventsPage() {
  const { site, branches } = await getChrome();
  return (
    <>
      <PageHero image="/images/pages/events-hero.jpg" imageMobile="/images/pages/events-hero-mobile.jpg" title="Bring everyone," italic="we bring the fire">
        <p className="mt-5 max-w-md leading-7 text-blush">From twelve cousins to a hundred and eighty guests, in our rooms or at your place.</p>
        <a href="#plan" className="btn btn-gold mt-7">Plan an event</a>
      </PageHero>

      <section aria-label="Kinds of events" className="bg-base py-16 lg:py-24">
        <div className="site-container space-y-10 lg:space-y-14">
          <div className="grid gap-10 lg:grid-cols-[690fr_486fr] lg:gap-6"><Pack p={PACKS[0]} /><Pack p={PACKS[1]} /></div>
          <div className="grid gap-10 lg:grid-cols-[486fr_690fr] lg:gap-6"><Pack p={PACKS[2]} /><Pack p={PACKS[3]} /></div>
        </div>
      </section>

      <section aria-labelledby="cater-title" className="bg-fade-left py-16 lg:py-24">
        <div className="site-container grid items-center gap-10 lg:grid-cols-[520px_1fr] lg:gap-20">
          <div className="relative aspect-[520/400] overflow-hidden rounded-[4px]"><Image src="/images/menu/kebab.jpg" alt="Seekh kebab for a garden party" fill sizes="(min-width:1024px) 520px, 100vw" className="object-cover" /></div>
          <div>
            <SectionHeading id="cater-title" title="We also come" italic="to you" text="The same charcoal grill, set up in your garden, office or hall. We bring the cooks, the plates and take everything back." />
            <ul className="mt-6 space-y-3 text-sm text-cream">
              {['Live karahi and tandoor counter', 'From 30 guests, anywhere in Lahore', 'Book at least five days before'].map((t) => <li key={t} className="flex items-center gap-3"><Check className="size-4 text-gold" />{t}</li>)}
            </ul>
          </div>
        </div>
      </section>

      <section id="plan" aria-labelledby="plan-title" className="scroll-mt-24 bg-base py-16 lg:py-28">
        <div className="site-container grid gap-10 lg:grid-cols-[1fr_560px] lg:gap-20">
          <div>
            <SectionHeading id="plan-title" title="Start with" italic="a few lines" text="A date and a number of guests is enough. We send you a menu and one clear price." />
            <a href={`tel:${site.phone.replace(/\s/g, '')}`} className="mt-6 inline-flex items-center gap-2 font-semibold text-cream hover:text-gold-light"><Phone className="size-5 text-gold" />{site.phone}</a>
          </div>
          <EventForm branches={branches} />
        </div>
      </section>
    </>
  );
}

function Pack({ p }: { p: (typeof PACKS)[number] }) {
  return (
    <article>
      <div className="relative aspect-[690/400] overflow-hidden rounded-[4px] lg:aspect-auto lg:h-[400px]"><Image src={p.image} alt="" fill sizes="(min-width:1024px) 690px, 100vw" className="object-cover" /></div>
      <div className="mt-4 flex items-baseline justify-between gap-4"><h3 className="font-display text-[1.75rem] text-cream">{p.title}</h3><span className="text-xs font-semibold text-gold-light">{p.size}</span></div>
      <p className="mt-1 text-sm text-blush">{p.text}</p>
    </article>
  );
}
