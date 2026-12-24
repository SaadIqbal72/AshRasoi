import Image from 'next/image';
import Link from 'next/link';
import { Armchair, ArrowRight, ChefHat, Clock, Fire, ForkKnife, Heart, Leaf, MapPin, SealCheck, Users } from '@/global/components/icons';
import { PageHero } from '@/website/components/ui/PageHero';
import { SectionHeading } from '@/website/components/ui/SectionHeading';
import { Monogram } from '@/website/components/ui/Monogram';
import { branches } from '@/global/lib/data/static';
import { getSiteContent } from '@/website/lib/data';

export const metadata = { title: 'About us', description: 'One clay oven in Lahore in 1998, three kitchens today. Same charcoal, same recipes, same welcome.' };

// the wording comes from Dashboard > Website (with written defaults); the icons stay with each position
const FACT_ICONS = [Fire, MapPin, Users, Leaf];
const VALUE_ICONS = [Fire, Leaf, SealCheck, Heart];

export default async function AboutPage() {
  const { about: a } = await getSiteContent();
  const SINCE = a.since;
  const FACTS = a.facts.map((f, i) => ({ ...f, icon: FACT_ICONS[i] }));
  const YEARS = a.years;
  const VALUES = a.values.map((v, i) => ({ ...v, icon: VALUE_ICONS[i] }));
  return (
    <>
      <PageHero image="/images/pages/about-hero.jpg" imageMobile="/images/pages/about-hero-mobile.jpg" title="One clay oven," italic="three kitchens">
        <p className="mt-5 max-w-md leading-7 text-blush">{a.intro}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/menu" className="btn btn-gold"><ForkKnife className="size-4" />See the menu</Link>
          <Link href="/live-tables" className="btn btn-outline"><Armchair className="size-4" />Reserve a table</Link>
        </div>
      </PageHero>

      {/* the facts, in one strip */}
      <section aria-label="Ash Rasoi in numbers" className="bg-base pb-16 lg:pb-24">
        <ul className="site-container grid grid-cols-2 gap-px overflow-hidden rounded-[6px] border border-line bg-line lg:grid-cols-4">
          {FACTS.map((f, i) => (
            <li key={i} className="group flex items-center gap-4 bg-base p-5 transition-colors duration-500 hover:bg-raise lg:p-7">
              <span className="grid size-12 shrink-0 place-items-center rounded-full border border-line text-gold transition-all duration-500 group-hover:border-gold group-hover:bg-gold group-hover:text-ink"><f.icon className="size-6" /></span>
              <span><span className="block font-display text-[2rem] leading-none text-cream lg:text-[2.5rem]">{f.value}</span><span className="mt-1 block text-xs text-blush lg:text-sm">{f.label}</span></span>
            </li>
          ))}
        </ul>
      </section>

      {/* the story as a timeline */}
      <section aria-labelledby="story-title" className="bg-fade-right py-16 lg:py-28">
        <div className="site-container grid gap-12 lg:grid-cols-[420px_1fr] lg:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <p className="eyebrow">Our story</p>
            <SectionHeading id="story-title" title="From a street corner" italic="to three kitchens" text={a.storyText} />
          </div>
          <ol className="relative space-y-10 border-l border-line pl-8 lg:space-y-14 lg:pl-12">
            {YEARS.map((y, i) => (
              <li key={i} className="relative">
                <span aria-hidden className="absolute -left-[41px] top-1 grid size-[18px] place-items-center rounded-full border border-gold bg-base lg:-left-[57px]"><span className="size-2 rounded-full bg-gold" /></span>
                <p className="font-display text-[2rem] leading-none text-gold-light lg:text-[2.5rem]">{y.year}</p>
                <p className="mt-3 text-lg font-semibold text-cream">{y.title}</p>
                <p className="mt-1.5 max-w-lg leading-7 text-blush">{y.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* the chef */}
      <section aria-labelledby="chef-title" className="bg-base py-16 lg:py-28">
        <div className="site-container grid items-center gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div className="relative">
            <div className="lift relative aspect-[4/3] overflow-hidden rounded-[6px]"><Image src="/images/pages/chef.jpg" alt="Our cooks at the open kitchen" fill sizes="(min-width:1024px) 620px, 100vw" className="object-cover" /></div>
            <div className="absolute -bottom-6 right-4 flex items-center gap-3 rounded-[6px] border border-gold/50 bg-deep/95 p-4 shadow-[0_24px_50px_-20px_rgb(0_0_0/.8)] backdrop-blur lg:-right-8">
              <span className="grid size-11 place-items-center rounded-full bg-gold text-ink"><ChefHat className="size-6" /></span>
              <span><span className="block text-sm font-semibold text-cream">Head of the fire</span><span className="block text-xs text-blush">Tastes every pot, since {SINCE}</span></span>
            </div>
          </div>
          <div className="space-y-6">
            <p className="eyebrow">The people</p>
            <SectionHeading id="chef-title" title={a.chefName} italic="runs the fire" text={a.chefText} />
            <blockquote className="border-l-2 border-gold pl-5 font-display text-2xl leading-snug text-gold-light">“{a.chefQuote}”</blockquote>
          </div>
        </div>
      </section>

      {/* what we stand for */}
      <section aria-labelledby="values-title" className="relative overflow-hidden bg-base py-16 lg:py-28">
        <Monogram className="-right-32 top-10 size-[520px]" />
        <div className="site-container relative">
          <div className="grid items-end gap-10 lg:grid-cols-[1fr_500px]">
            <div><p className="eyebrow">What we stand for</p><SectionHeading id="values-title" title="Good food" italic="needs little" /></div>
            <div className="relative aspect-[900/640] overflow-hidden rounded-[6px] lg:aspect-[500/220]"><Image src="/images/pages/market.jpg" alt="Tomatoes and cucumber from the morning market" fill sizes="(min-width:1024px) 500px, 100vw" className="object-cover" /></div>
          </div>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {VALUES.map((v, i) => (
              <li key={i} className="group rounded-[6px] border border-line bg-raise/40 p-6 transition-all duration-500 hover:-translate-y-1.5 hover:border-gold/70 hover:bg-raise">
                <span className="grid size-12 place-items-center rounded-full bg-gold/10 text-gold transition-all duration-500 group-hover:bg-gold group-hover:text-ink"><v.icon className="size-6" /></span>
                <p className="mt-5 font-display text-xl text-cream">{v.title}</p>
                <p className="mt-2 text-sm leading-6 text-blush">{v.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* the three kitchens */}
      <section aria-labelledby="kitchens-title" className="bg-fade-left py-16 lg:py-28">
        <div className="site-container">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="kitchens-title" title="Three kitchens," italic="one recipe book" />
            <Link href="/contact" className="link-caps">Directions and hours <ArrowRight className="size-4" /></Link>
          </div>
          <ul className="mt-10 grid gap-5 md:grid-cols-3 lg:gap-6">
            {branches.map((b) => (
              <li key={b.id}>
                <article className="lift group overflow-hidden rounded-[6px] border border-line bg-deep">
                  <div className="relative aspect-[16/10] overflow-hidden"><Image src={b.image} alt={`${b.name} kitchen`} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover" /></div>
                  <div className="space-y-2 p-5">
                    <h3 className="font-display text-xl text-cream">{b.name}</h3>
                    <p className="flex items-center gap-2 text-sm text-blush"><MapPin className="size-4 text-gold" />{b.address}</p>
                    <p className="flex items-center gap-2 text-sm text-blush"><Clock className="size-4 text-gold" />{b.hours}</p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="come-title" className="bg-base pb-16 pt-4 lg:pb-28">
        <div className="site-container">
          <div className="grid gap-4 lg:grid-cols-[2fr_1fr] lg:gap-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[6px] lg:aspect-auto lg:h-[440px]"><Image src="/images/pages/room.jpg" alt="Lunch at DHA Phase 5" fill sizes="(min-width:1024px) 790px, 100vw" className="object-cover" /></div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-[6px] lg:aspect-auto lg:h-[440px]"><Image src="/images/pages/deck.jpg" alt="The terrace under the lights" fill sizes="(min-width:1024px) 390px, 100vw" className="object-cover object-left" /></div>
          </div>
          <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <SectionHeading id="come-title" title="Come in," italic="the room is warm" text="Walk in, or pick your exact table on the live map before you leave home." />
            <div className="flex flex-col gap-3 sm:flex-row"><Link href="/menu" className="btn btn-gold"><ForkKnife className="size-4" />See the menu</Link><Link href="/live-tables" className="btn btn-outline"><Armchair className="size-4" />Reserve a table</Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
