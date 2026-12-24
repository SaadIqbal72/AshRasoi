import { Star } from '@/global/components/icons';
import { Monogram } from '@/website/components/ui/Monogram';
import { SectionHeading } from '@/website/components/ui/SectionHeading';
import { Carousel } from '@/website/components/ui/Carousel';

const initials = (n) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** What guests say: review cards that slide, with stars, the words, and who wrote them. */
export function GuestReview({ reviews, review }) {
  const list = reviews?.length ? reviews : review ? [review] : [];
  if (!list.length) return null;
  const sample = list.some((r) => r.isSample);
  return (
    <section aria-labelledby="reviews-title" className="relative overflow-hidden bg-base py-16 lg:py-28">
      <Monogram className="-right-24 top-6 size-[300px] lg:size-[480px]" />
      <div className="site-container relative">
        <Carousel label="Guest reviews" autoplay={6500} itemClass="w-[88%] sm:w-[calc((100%-20px)/2)] lg:w-[calc((100%-48px)/3)]"
          head={(
            <div>
              <SectionHeading id="reviews-title" title="Guests say it" italic="better than we can" />
              {sample ? <span className="mt-4 inline-block rounded-full border border-line px-3 py-1 text-xs font-semibold text-gold-light">Sample reviews, replace with real ones</span> : null}
            </div>
          )}>
          {list.map((r) => {
            const stars = r.rating ?? 5;
            const [name, note] = r.note ? [r.author, r.note] : r.author.split(/,\s*(.+)/);
            return (
              <figure key={r.id} className="group relative flex h-full flex-col rounded-[6px] border border-line bg-[linear-gradient(160deg,rgb(94_21_28/.75),rgb(42_5_9/.85))] p-7 transition-colors duration-500 hover:border-gold/70 lg:p-8">
                <span aria-hidden className="absolute right-6 top-2 font-display text-[6rem] leading-none text-gold/15 transition-colors duration-500 group-hover:text-gold/30">”</span>
                <div className="flex gap-1" aria-label={`${stars} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} weight="fill" className={`size-[18px] ${n <= stars ? 'text-gold' : 'text-line'}`} />)}
                </div>
                <blockquote className="mt-5 flex-1 text-[1.0625rem] leading-8 text-cream">“{r.quote}”</blockquote>
                <figcaption className="mt-7 flex items-center gap-3 border-t border-line pt-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold font-display text-sm text-ink">{initials(name)}</span>
                  <span className="min-w-0"><span className="block font-semibold text-cream">{name}</span>{note ? <span className="block truncate text-xs text-blush">{note}</span> : null}</span>
                </figcaption>
              </figure>
            );
          })}
        </Carousel>
      </div>
    </section>
  );
}
