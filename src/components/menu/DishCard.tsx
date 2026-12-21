'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Clock, Leaf, Pepper, Plus } from '@phosphor-icons/react';
import type { MenuItem } from '@/types/domain';
import { rupees } from '@/lib/format';
import { useCart } from '@/components/cart/CartProvider';
import { Stepper } from '@/components/cart/Stepper';
import { lineKey } from '@/lib/pricing';

export function TagBadge({ tag }: { tag: 'spicy' | 'vegetarian' }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-[2px] bg-ink/85 px-2 py-1 text-[0.6875rem] font-semibold text-cream">
      {tag === 'spicy' ? <Pepper weight="fill" className="size-3 text-gold" /> : <Leaf weight="fill" className="size-3 text-gold" />}
      {tag === 'spicy' ? 'Spicy' : 'Vegetarian'}
    </span>
  );
}

/** Default options for a quick add from the card: first size, no extras. */
export const quickOptions = (m: MenuItem) => (m.sizes?.length ? m.sizes[0].label : '');
export const quickPrice = (m: MenuItem) => (m.sizes?.length ? m.sizes[0].price : m.price);

export function DishCard({ item, priority }: { item: MenuItem; priority?: boolean }) {
  const c = useCart();
  const opts = quickOptions(item);
  const key = lineKey(item.slug, opts);
  const qty = c.lines.find((l) => l.key === key)?.quantity ?? 0;
  const off = !item.isAvailable;
  const add = () => c.add({ slug: item.slug, name: item.name, image: item.image, options: opts, unitPrice: quickPrice(item), sizeId: item.sizes?.[0]?.id });

  return (
    <article className={`group flex flex-col overflow-hidden rounded-[4px] border border-line bg-raise/70 ${off ? 'opacity-60' : ''}`}>
      <Link href={`/menu/${item.slug}`} className="relative block aspect-[3/2] overflow-hidden" tabIndex={-1} aria-hidden>
        {item.image ? <Image src={item.image} alt="" fill priority={priority} sizes="(min-width:1024px) 384px, (min-width:640px) 50vw, 100vw" className={`object-cover transition-transform duration-500 group-hover:scale-[1.03] ${off ? 'grayscale' : ''}`} /> : null}
        {item.tags[0] ? <span className="absolute left-3 top-3"><TagBadge tag={item.tags[0]} /></span> : null}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[1.375rem] leading-tight text-cream"><Link href={`/menu/${item.slug}`} className="hover:text-gold-light">{item.name}</Link></h3>
        <p className="mt-1 text-sm text-blush">{item.description}</p>
        <div className="mt-auto flex items-center justify-between pt-5">
          <p className="text-lg font-semibold text-gold-light">{rupees(quickPrice(item))}</p>
          {off ? <span className="inline-flex items-center gap-1.5 text-xs text-mute"><Clock className="size-4" />{item.backAt ?? 'Not today'}</span>
            : qty ? <Stepper value={qty} onChange={(q) => c.setQuantity(key, q)} label={item.name} />
            : <button type="button" onClick={add} aria-label={`Add ${item.name} to your order`} className="grid size-10 place-items-center rounded-[2px] bg-gold text-ink hover:bg-gold-light"><Plus className="size-5" /></button>}
        </div>
      </div>
    </article>
  );
}
