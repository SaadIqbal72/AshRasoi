'use client';
import { useEffect } from 'react';
import { useCart } from '@/website/components/cart/CartProvider';

/** Empties the cart once, after an order is placed. */
export function ClearCart() {
  const c = useCart();
  useEffect(() => { if (c.ready) c.clear(); }, [c.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
