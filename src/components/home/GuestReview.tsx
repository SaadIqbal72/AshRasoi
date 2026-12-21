import { Star } from '@phosphor-icons/react/ssr';
import { Monogram } from '@/components/ui/Monogram';
import type { Review } from '@/types/domain';

export function GuestReview({ review }: { review: Review }) {
  return (
    <section aria-label="What guests say" className="relative overflow-hidden bg-base py-16 lg:py-28">
      <Monogram className="left-1/2 top-6 size-[240px] -translate-x-1/2 lg:size-[420px]" />
      <figure className="site-container relative flex flex-col items-center gap-6 text-center">
        <div className="flex gap-1.5" aria-label="5 out of 5 stars">{[0, 1, 2, 3, 4].map((i) => <Star key={i} weight="fill" className="size-5 text-gold" />)}</div>
        <blockquote className="max-w-[900px] font-display text-[1.75rem] italic leading-snug text-cream lg:text-5xl lg:leading-tight">“{review.quote}”</blockquote>
        <figcaption className="text-sm text-blush">{review.author}</figcaption>
        {review.isSample ? <span className="rounded-[2px] border border-line px-3 py-1 text-xs font-semibold text-gold-light">Sample review, replace with a real one</span> : null}
      </figure>
    </section>
  );
}
