'use client';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChefHat } from '@phosphor-icons/react';
import type { MenuItem } from '@/types/domain';
import { rupees } from '@/lib/format';
import { useCart } from '@/components/cart/CartProvider';
import { Stepper } from '@/components/cart/Stepper';

/** Size, extras, note and quantity for one dish, then "Add to order". */
export function DishOrder({ item }: { item: MenuItem }) {
  const c = useCart();
  const router = useRouter();
  const [size, setSize] = useState(item.sizes?.[0]?.id ?? '');
  const [extras, setExtras] = useState<string[]>(item.extras?.filter((e) => e.price === 0).map((e) => e.id) ?? []);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const chosenSize = item.sizes?.find((s) => s.id === size);
  const chosenExtras = item.extras?.filter((e) => extras.includes(e.id)) ?? [];
  const unit = (chosenSize?.price ?? item.price) + chosenExtras.reduce((s, e) => s + e.price, 0);
  const options = useMemo(() => [chosenSize?.label, ...chosenExtras.map((e) => e.label.replace(/^Extra /, 'extra ')), note.trim() && `note: ${note.trim()}`].filter(Boolean).join(', '), [chosenSize, chosenExtras, note]);

  const add = () => {
    c.add({ slug: item.slug, name: item.name, image: item.image, options, unitPrice: unit, sizeId: size || undefined, extraIds: extras, note: note.trim() || undefined }, qty);
    setAdded(true);
    c.setOpen(true);
  };

  if (!item.isAvailable) return <p className="rounded-[4px] border border-line p-4 text-sm text-blush">This dish is not ready right now. {item.backAt}.</p>;

  return (
    <div className="space-y-8">
      {item.sizes?.length ? (
        <fieldset>
          <legend className="font-display text-xl text-cream">Size</legend>
          <div className="mt-3 divide-y divide-line border-y border-line">
            {item.sizes.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-3 py-3 text-sm">
                <input type="radio" name="size" checked={size === s.id} onChange={() => setSize(s.id)} className="peer sr-only" />
                <span aria-hidden className="grid size-5 place-items-center rounded-full border border-mute peer-checked:border-gold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold">
                  {size === s.id ? <span className="size-2.5 rounded-full bg-gold" /> : null}
                </span>
                <span className="flex-1 text-cream">{s.label}</span>
                <span className="font-semibold text-gold-light">{rupees(s.price)}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
      {item.extras?.length ? (
        <fieldset>
          <legend className="font-display text-xl text-cream">Add something</legend>
          <div className="mt-3 divide-y divide-line border-y border-line">
            {item.extras.map((e) => {
              const on = extras.includes(e.id);
              return (
                <label key={e.id} className="flex cursor-pointer items-center gap-3 py-3 text-sm">
                  <input type="checkbox" checked={on} onChange={() => setExtras((x) => (on ? x.filter((i) => i !== e.id) : [...x, e.id]))} className="peer sr-only" />
                  <span aria-hidden className={`grid size-5 place-items-center rounded-[2px] border peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold ${on ? 'border-gold bg-gold text-ink' : 'border-mute'}`}>{on ? <Check weight="bold" className="size-3.5" /> : null}</span>
                  <span className="flex-1 text-cream">{e.label}</span>
                  <span className="font-semibold text-gold-light">{e.price ? rupees(e.price) : 'Free'}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}
      <label className="flex gap-3 rounded-[4px] border border-line bg-rail/70 p-3 focus-within:border-gold">
        <span className="grid size-10 shrink-0 place-items-center rounded-[2px] bg-raise text-gold"><ChefHat className="size-5" /></span>
        <span className="flex-1"><span className="block text-[0.6875rem] text-mute">Note for the kitchen</span>
          <textarea value={note} maxLength={120} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Less salt, please" className="w-full resize-none bg-transparent text-sm text-cream outline-none placeholder:text-mute/70" /></span>
      </label>
      <div className="flex gap-3">
        <Stepper value={qty} min={1} onChange={setQty} label={item.name} />
        <button type="button" onClick={add} className="btn btn-gold h-9 flex-1">Add to order, {rupees(unit * qty)}</button>
      </div>
      {added ? <p role="status" className="text-sm text-gold-light">Added. <button type="button" onClick={() => router.push('/checkout')} className="underline">Go to checkout</button></p> : null}
    </div>
  );
}
