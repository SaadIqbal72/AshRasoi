import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Plus } from '@phosphor-icons/react/ssr';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { rupees } from '@/lib/format';
import type { Dish } from '@/types/domain';

export function SignatureDishes({ dishes }: { dishes: Dish[] }) {
  return (
    <section aria-labelledby="sig-title" className="bg-base py-16 lg:py-28">
      <div className="site-container">
        <div className="flex items-end justify-between gap-6">
          <SectionHeading id="sig-title" title="Three plates" italic="everyone talks about" />
          <Link href="/menu" className="link-caps hidden lg:inline-flex">See the full menu <ArrowRight className="size-4" /></Link>
        </div>
        <ul className="mt-10 grid gap-4 lg:mt-14 lg:grid-cols-3 lg:items-start lg:gap-6">
          {dishes.map((d, i) => (
            <li key={d.id} className={i === 1 ? '' : 'lg:pt-10'}>
              <article className={`relative flex flex-col justify-end overflow-hidden rounded-[4px] bg-deep ${i === 1 ? 'h-[400px] lg:h-[560px]' : 'h-[400px] lg:h-[520px]'}`}>
                {d.image ? <Image src={d.image} alt="" fill sizes="(min-width: 1024px) 384px, 100vw" className="object-cover" /> : null}
                <div className="relative space-y-1 p-7">
                  <h3 className="font-display text-[1.75rem] leading-tight text-cream">{d.name}</h3>
                  <p className="text-sm text-blush">{d.description}</p>
                  <div className="flex items-center justify-between pt-2">
                    <p className="text-xl font-semibold text-gold-light">{rupees(d.price)}</p>
                    <Link href={`/menu#${d.id}`} aria-label={`Add ${d.name} to your order`} className="grid size-11 place-items-center rounded-[2px] bg-gold text-ink hover:bg-gold-light"><Plus className="size-5" /></Link>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
        <Link href="/menu" className="btn btn-outline mt-4 w-full lg:hidden">See the full menu</Link>
      </div>
    </section>
  );
}
