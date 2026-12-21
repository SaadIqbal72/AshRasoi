import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Clock, MapPin } from '@phosphor-icons/react/ssr';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { Branch } from '@/types/domain';

export function Branches({ branches }: { branches: Branch[] }) {
  return (
    <section aria-labelledby="visit-title" className="bg-fade-right py-16 lg:py-28">
      <div className="site-container">
        <SectionHeading id="visit-title" title="Three kitchens," italic="one fire" />
        <ul className="mt-10 grid gap-4 lg:mt-14 lg:grid-cols-3 lg:gap-6">
          {branches.map((b) => (
            <li key={b.id}>
              <Link href={`/contact?branch=${b.slug}`} className="group block overflow-hidden rounded-[4px] border border-line bg-raise/60 hover:border-gold">
                <div className="relative h-[200px]"><Image src={b.image} alt={`Ash Rasoi ${b.name}`} fill sizes="(min-width: 1024px) 384px, 100vw" className="object-cover" /></div>
                <div className="space-y-3 p-6">
                  <h3 className="font-display text-[1.75rem] text-cream">{b.name}</h3>
                  <p className="flex items-center gap-2.5 text-sm text-blush"><MapPin className="size-4 text-gold" />{b.address}</p>
                  <p className="flex items-center gap-2.5 text-sm text-blush"><Clock className="size-4 text-gold" />{b.hours}</p>
                  <p className="flex items-center justify-between border-t border-line pt-4 text-sm font-semibold">
                    <span className="inline-flex items-center gap-2 text-gold-light"><span className={`size-2 rounded-full ${b.isOpen ? 'bg-live' : 'bg-mute'}`} />{b.liveNote}</span>
                    <ArrowRight className="size-4 text-gold transition-transform group-hover:translate-x-1" />
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
