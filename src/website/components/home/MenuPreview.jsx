import { BookOpen, ForkKnife } from '@/global/components/icons';
import Link from 'next/link';
import { Monogram } from '@/website/components/ui/Monogram';
import { SectionHeading } from '@/website/components/ui/SectionHeading';
import { rupees } from '@/global/lib/format';

export function MenuPreview({ groups }) {
  return (
    <section aria-labelledby="menu-title" className="bg-fade-right relative overflow-hidden py-16 lg:py-28">
      <Monogram className="-right-16 top-0 size-[300px] lg:right-[calc(50%-720px+20px)] lg:size-[620px]" />
      <div className="site-container relative">
        <SectionHeading id="menu-title" title="A short menu," italic="cooked properly" center />
        <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-[1fr_1px_1fr] lg:gap-16">
          {groups.map((g, gi) => (
            <div key={g.id} className={gi === 1 ? 'lg:col-start-3' : ''}>
              <h3 className="font-display text-[1.75rem] italic text-gold">{g.title}</h3>
              <ul className="mt-5 divide-y divide-line">
                {g.dishes.map((d) => (
                  <li key={d.id} className="flex items-baseline justify-between gap-6 py-4">
                    <span><span className="block font-display text-[1.375rem] text-cream">{d.name}</span><span className="block text-sm text-blush">{d.description}</span></span>
                    <span className="shrink-0 text-sm font-semibold text-gold-light">{rupees(d.price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <span aria-hidden className="hidden bg-line lg:col-start-2 lg:row-start-1 lg:block" />
        </div>
        <div className="mt-12 flex flex-col gap-3 sm:flex-row sm:justify-center sm:gap-4">
          <Link href="/menu" className="btn btn-gold"><ForkKnife className="size-4" />Order online</Link>
          <Link href="/menu" className="btn btn-outline"><BookOpen className="size-4" />Full menu</Link>
        </div>
      </div>
    </section>
  );
}
