'use client';
import { Handbag } from '@/global/components/icons';
import { useCart } from './CartProvider';
import { rupees } from '@/global/lib/format';

const ETA = { delivery: 'Delivery, about 40 minutes', pickup: 'Pickup, about 25 minutes', dine_in: 'Dine in' };

/** Gold bar that sits at the bottom of the menu while the order has dishes. */
export function CartBar() {
  const c = useCart();
  if (!c.count) return null;
  return (
    <div className="sticky bottom-4 z-30 mt-10">
      <div className="flex items-center gap-4 rounded-[2px] bg-gold px-4 py-3 text-ink shadow-[0_18px_40px_-16px_rgb(0_0_0/.7)]">
        <Handbag className="size-5" />
        <span className="text-sm font-semibold">{c.count} {c.count === 1 ? 'dish' : 'dishes'}</span>
        <span className="ml-auto hidden text-sm sm:block">{ETA[c.mode]}</span>
        <span className="text-sm font-bold">{rupees(c.totals.dishes)}</span>
        <button type="button" onClick={() => c.setOpen(true)} className="btn btn-ink btn-sm"><Handbag className="size-4" />View order</button>
      </div>
    </div>
  );
}
