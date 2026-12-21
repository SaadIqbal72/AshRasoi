import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/ssr';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { EventPackage } from '@/types/domain';

export function EventsTeaser({ events }: { events: EventPackage[] }) {
  return (
    <section aria-labelledby="events-title" className="bg-fade-left py-16 lg:py-28">
      <div className="site-container">
        <div className="flex items-end justify-between gap-6">
          <SectionHeading id="events-title" title="Bring everyone," italic="we have the long table" />
          <Link href="/events" className="link-caps hidden lg:inline-flex">Plan an event <ArrowRight className="size-4" /></Link>
        </div>
        <ul className="mt-10 grid gap-7 lg:mt-14 lg:grid-cols-[690fr_486fr] lg:gap-6">
          {events.map((e) => (
            <li key={e.id}>
              <Link href="/events" className="group block space-y-5">
                <div className="relative h-[220px] overflow-hidden rounded-[4px] lg:h-[440px]">
                  <Image src={e.image} alt="" fill sizes="(min-width: 1024px) 690px, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span><span className="block font-display text-[1.75rem] text-cream">{e.title}</span><span className="block text-sm text-blush">{e.text}</span></span>
                  <ArrowRight className="size-[22px] shrink-0 text-gold" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/events" className="btn btn-outline mt-7 w-full lg:hidden">Plan an event</Link>
      </div>
    </section>
  );
}
