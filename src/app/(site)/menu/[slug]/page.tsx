import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Clock } from '@phosphor-icons/react/ssr';
import { getMenuItem, getMenu } from '@/lib/data';
import { DishOrder } from '@/components/menu/DishOrder';
import { DishCard, TagBadge } from '@/components/menu/DishCard';
import { SectionHeading } from '@/components/ui/SectionHeading';

type P = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const { items } = await getMenu();
  return items.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { item } = await getMenuItem((await params).slug);
  return item ? { title: item.name, description: item.longDescription ?? item.description } : {};
}

export default async function DishPage({ params }: P) {
  const { item, pairs } = await getMenuItem((await params).slug);
  if (!item) notFound();
  const [first, ...rest] = item.name.split(' ');
  return (
    <>
      <section className="pt-header">
        <div className="site-container pb-16 pt-8 lg:pb-24 lg:pt-12">
          <Link href="/menu" className="link-caps"><ArrowLeft className="size-4" />Back to the menu</Link>
          <div className="mt-8 grid gap-10 lg:grid-cols-[600px_1fr] lg:gap-20">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[4px] lg:aspect-[600/760]">
              <Image src={item.largeImage ?? item.image!} alt={item.name} fill priority sizes="(min-width:1024px) 600px, 100vw" className="object-cover" />
            </div>
            <div>
              <div className="flex flex-wrap gap-2">
                {item.tags.map((t) => <TagBadge key={t} tag={t} />)}
                <span className="inline-flex items-center gap-1 rounded-[2px] border border-line px-2 py-1 text-[0.6875rem] font-semibold text-cream"><Clock className="size-3 text-gold" />{item.minutes} minutes</span>
              </div>
              <h1 className="mt-5 font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[3.5rem]">{rest.length ? first : item.name}{rest.length ? <span className="block italic text-gold-light">{rest.join(' ')}</span> : null}</h1>
              <p className="mt-5 max-w-lg leading-7 text-blush">{item.longDescription ?? item.description}</p>
              <div className="mt-8 border-t border-line pt-8"><DishOrder item={item} /></div>
            </div>
          </div>
        </div>
      </section>
      {pairs.length ? (
        <section className="bg-fade-right py-16 lg:py-24">
          <div className="site-container">
            <SectionHeading title="Good with" italic="a full table" />
            <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">{pairs.map((m) => <li key={m.slug}><DishCard item={m} /></li>)}</ul>
          </div>
        </section>
      ) : null}
    </>
  );
}
