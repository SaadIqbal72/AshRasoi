import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Fire, Leaf, Plus } from '@/global/components/icons';
import { SectionHeading } from '@/website/components/ui/SectionHeading';
import { Carousel } from '@/website/components/ui/Carousel';
import { rupees } from '@/global/lib/format';

const TAG = { spicy: ['Spicy', Fire], vegetarian: ['Vegetarian', Leaf] };

export function SignatureDishes({ dishes }) {
  return (
    <section aria-labelledby="sig-title" className="overflow-hidden bg-base py-16 lg:py-28">
      <div className="site-container">
        <Carousel label="Plates guests love" autoplay={5000}
          head={<SectionHeading id="sig-title" title="The plates" italic="everyone talks about" text="Cooked over real charcoal, the way we have since 1998. Swipe for more." />}
          extra={<Link href="/menu" className="link-caps hidden lg:inline-flex">Full menu <ArrowRight className="size-4" /></Link>}>
          {dishes.map((d, i) => (
            <article key={d.id} className="lift group relative flex h-[440px] flex-col justify-end overflow-hidden rounded-[4px] bg-deep lg:h-[520px]">
              {d.image ? <Image src={d.image} alt="" fill sizes="(min-width: 1024px) 384px, 82vw" priority={i < 3} className="object-cover" /> : null}
              <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgb(11_2_3/.55)_65%,rgb(11_2_3/.92)_100%)]" />
              {d.isSignature ? <span className="absolute left-4 top-4 rounded-full bg-gold px-3 py-1 text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink">Signature</span> : null}
              <div className="relative space-y-1.5 p-6 lg:p-7">
                {d.tags?.length ? (
                  <div className="flex gap-1.5">{d.tags.filter((t) => TAG[t]).map((t) => { const [l, I] = TAG[t]; return <span key={t} className="inline-flex items-center gap-1 rounded-full border border-cream/25 bg-night/40 px-2 py-0.5 text-[0.6875rem] text-cream backdrop-blur"><I className="size-3.5 text-gold" />{l}</span>; })}</div>
                ) : null}
                <h3 className="font-display text-[1.625rem] leading-tight text-cream">{d.name}</h3>
                <p className="text-sm text-blush">{d.description}</p>
                <div className="flex items-center justify-between pt-2">
                  <p className="text-xl font-semibold text-gold-light">{rupees(d.price)}</p>
                  <Link href={d.href ?? '/menu'} aria-label={`Order ${d.name}`} className="grid size-11 place-items-center rounded-full bg-gold text-ink transition-all duration-300 hover:rotate-90 hover:bg-cream"><Plus weight="bold" className="size-5" /></Link>
                </div>
              </div>
            </article>
          ))}
        </Carousel>
        <Link href="/menu" className="btn btn-outline mt-8 w-full lg:hidden">See the full menu <ArrowRight className="size-4" /></Link>
      </div>
    </section>
  );
}
