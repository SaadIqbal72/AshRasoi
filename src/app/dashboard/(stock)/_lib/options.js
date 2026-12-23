/** Plain lists for Menu, Recipes, Inventory and Purchasing, shared by server pages and client parts (never put these in a 'use client' file). */

export const UNITS = [['kg', 'Kilograms (kg)'], ['L', 'Litres (L)'], ['pcs', 'Pieces'], ['dozen', 'Dozens'], ['pack', 'Packs']];
export const unitShort = (u) => ({ kg: 'kg', L: 'L', pcs: 'pcs', dozen: 'doz', pack: 'pack' }[u] ?? u);

/** Recipes are typed in grams and millilitres for kg and L items; everything is saved in the item's own unit. */
export const SMALL = { kg: ['g', 1000], L: ['ml', 1000] };
export const toSmall = (qty, unit) => (SMALL[unit] ? Number(qty) * SMALL[unit][1] : Number(qty));
export const fromSmall = (qty, unit) => (SMALL[unit] ? Number(qty) / SMALL[unit][1] : Number(qty));
export const smallUnit = (unit) => SMALL[unit]?.[0] ?? unitShort(unit);

export const STOCK_GROUPS = [
  ['meat', 'Meat and fish'], ['produce', 'Fruit and vegetables'], ['dairy', 'Dairy and eggs'], ['dry', 'Rice, flour and oil'],
  ['spices', 'Spices and sauces'], ['drinks', 'Drinks'], ['packaging', 'Packaging'], ['other', 'Other'],
];
export const groupName = (k) => STOCK_GROUPS.find(([id]) => id === k)?.[1] ?? 'Other';

export const WASTE_REASONS = [['spoiled', 'Spoiled or past its date'], ['cooked', 'Cooked wrong or sent back'], ['left', 'Left over at closing'], ['other', 'Something else']];
export const wasteName = (k) => ({ spoiled: 'Spoiled', cooked: 'Cooked wrong', left: 'Left over', other: 'Other' }[k] ?? 'Thrown away');

export const PO_STATUS = {
  draft: ['Draft', 'bg-[#f0f0f2] text-[#3a3a3e]'],
  ordered: ['Ordered', 'bg-[#fff1d1] text-[#855300]'],
  received: ['Received', 'bg-[#e3f4eb] text-[#1c7549]'],
  cancelled: ['Cancelled', 'bg-[#fdecea] text-[#b82118]'],
};

/** How full the shelf is, compared with the low stock level. */
export function stockState(onHand, par) {
  if (onHand <= 0) return ['out', 'Out', 'bg-[#d92b20] text-white'];
  if (par > 0 && onHand <= par) return ['low', 'Low', 'bg-[#fff1d1] text-[#855300]'];
  return ['ok', 'In stock', 'bg-[#e3f4eb] text-[#1c7549]'];
}

/** Amounts without trailing zeros: 2.5 kg, 12 pcs, 0.25 L. */
export const qty = (n, unit) => `${Number((Number(n) || 0).toFixed(3)).toLocaleString('en-PK', { maximumFractionDigits: 3 })} ${unitShort(unit)}`;

/** Order again up to twice the low level. */
export const suggestQty = (onHand, par) => Math.max(0, Math.ceil(par * 2 - Math.max(0, onHand)));

/** Food cost share: under 30% is healthy for a restaurant, over 40% needs a look. */
export function costTone(share) {
  if (share == null) return 'text-[#8e8e95]';
  if (share <= 30) return 'text-[#1c7549]';
  if (share <= 40) return 'text-[#855300]';
  return 'text-[#b82118]';
}

export const STOCK_ROLES = ['owner', 'manager', 'chef'];
export const BOSS_ROLES = ['owner', 'manager'];
