import type { CartLine, OrderTotals, ServiceMode } from '@/types/domain';

/** Codes the website accepts. In Supabase this moves to a table. */
export const DISCOUNTS: Record<string, number> = { ASH10: 0.1 };
export const DELIVERY_FEE = 150;
export const TAX_RATE = 0.16;

export const discountRate = (code?: string) => (code ? DISCOUNTS[code.trim().toUpperCase()] ?? 0 : 0);

export function totals(lines: CartLine[], mode: ServiceMode, code?: string): OrderTotals {
  const dishes = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const discount = Math.round(dishes * discountRate(code));
  const delivery = mode === 'delivery' && dishes > 0 ? DELIVERY_FEE : 0;
  const tax = Math.round((dishes - discount) * TAX_RATE);
  return { dishes, discount, delivery, tax, total: dishes - discount + delivery + tax };
}

export const lineKey = (slug: string, options: string) => `${slug}|${options}`;
