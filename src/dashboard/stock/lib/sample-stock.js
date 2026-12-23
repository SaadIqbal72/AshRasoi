import 'server-only';
import { db } from '@/dashboard/waiter-and-cashier/lib/data';

/** Made-up stock for sample mode, built on the sample menu. Read-only: changes need the database. */

const ago = (h) => new Date(Date.now() - h * 3600_000).toISOString();
const day = (d) => new Date(Date.now() + d * 86400_000).toISOString().slice(0, 10);

const SUPPLIERS = [
  { id: 's1', name: 'Lahore Meat Co', contact: 'Asif Butt', phone: '03001234567', note: 'Delivers before 10 am, closed Fridays' },
  { id: 's2', name: 'Sabzi Mandi Traders', contact: 'Rafiq', phone: '03214567890', note: 'Cash on delivery' },
  { id: 's3', name: 'Metro Cash and Carry', contact: null, phone: '04235761000', note: 'Pick up, card accepted' },
];

const STOCK = [
  ['i1', 'Chicken, whole', 'kg', 'meat', 640, 12, 'Lahore Meat Co', 's1', 18.5],
  ['i2', 'Beef, boneless', 'kg', 'meat', 1650, 6, 'Lahore Meat Co', 's1', 4.2],
  ['i3', 'Mutton', 'kg', 'meat', 2400, 4, 'Lahore Meat Co', 's1', 5],
  ['i4', 'Basmati rice', 'kg', 'dry', 420, 15, 'Metro Cash and Carry', 's3', 32],
  ['i5', 'Cooking oil', 'L', 'dry', 570, 8, 'Metro Cash and Carry', 's3', 6.5],
  ['i6', 'Flour (maida)', 'kg', 'dry', 150, 10, 'Metro Cash and Carry', 's3', 22],
  ['i7', 'Tomatoes', 'kg', 'produce', 180, 10, 'Sabzi Mandi Traders', 's2', 7],
  ['i8', 'Onions', 'kg', 'produce', 140, 12, 'Sabzi Mandi Traders', 's2', 25],
  ['i9', 'Green chillies', 'kg', 'produce', 320, 2, 'Sabzi Mandi Traders', 's2', 2.8],
  ['i10', 'Yogurt', 'kg', 'dairy', 260, 6, null, null, 9],
  ['i11', 'Mozzarella', 'kg', 'dairy', 2100, 3, 'Metro Cash and Carry', 's3', 0],
  ['i12', 'Milk', 'L', 'dairy', 220, 10, null, null, 14],
  ['i13', 'Burger buns', 'pcs', 'dry', 35, 30, 'Metro Cash and Carry', 's3', 48],
  ['i14', 'Potatoes', 'kg', 'produce', 110, 15, 'Sabzi Mandi Traders', 's2', 11],
  ['i15', 'Karahi masala', 'pack', 'spices', 240, 4, 'Metro Cash and Carry', 's3', 9],
  ['i16', 'Takeaway boxes', 'pcs', 'packaging', 28, 100, 'Metro Cash and Carry', 's3', 160],
];

const RECIPES = {
  'charcoal-karahi': [['i1', 0.6], ['i5', 0.08], ['i7', 0.25], ['i9', 0.03], ['i15', 0.1]],
  'sindhi-biryani': [['i1', 0.25], ['i4', 0.2], ['i5', 0.04], ['i10', 0.05], ['i8', 0.08], ['i14', 0.08]],
  'grilled-beef-steak': [['i2', 0.3], ['i14', 0.2], ['i5', 0.03]],
  'seekh-kebab': [['i2', 0.25], ['i8', 0.05], ['i9', 0.01]],
  'ash-chicken-burger': [['i1', 0.18], ['i13', 1], ['i5', 0.03], ['i14', 0.15]],
  'fire-wings': [['i1', 0.35], ['i5', 0.06]],
  'roghni-naan': [['i6', 0.15], ['i12', 0.03]],
  'sweet-lassi': [['i10', 0.25], ['i12', 0.1]],
  'masala-fries': [['i14', 0.25], ['i5', 0.05]],
  'tandoori-pizza': [['i6', 0.22], ['i11', 0.15], ['i1', 0.12], ['i7', 0.08]],
  'doodh-patti': [['i12', 0.2]],
};

const stockItems = () => STOCK.map(([id, name, unit, category, cost, par, supplier, supplierId, onHand]) => ({
  id, name, unit, category, cost, par, supplier, supplierId, onHand, countedAt: ago(30), dishes: Object.values(RECIPES).filter((r) => r.some(([i]) => i === id)).length,
  usedWeek: Math.round(par * 1.6 * 10) / 10,
}));
const costOf = (lines) => Math.round(lines.reduce((s, [i, q]) => s + q * (STOCK.find((x) => x[0] === i)?.[4] ?? 0), 0) * 100) / 100;

export function sampleMenuAdmin() {
  const m = db.sample.sampleMenu();
  return {
    canEdit: true, sample: true,
    categories: m.categories.map((c) => ({ ...c, image: null, count: m.items.filter((i) => i.categoryId === c.id).length })),
    items: m.items.map((i, n) => ({
      ...i, short: '', description: '', vegetarian: /salad|lassi|naan|fries|margarita|chai|jamun/.test(i.id), signature: n < 2,
      cost: RECIPES[i.id] ? costOf(RECIPES[i.id]) : null, recipe: RECIPES[i.id]?.length ?? 0, sold: Math.max(0, 140 - n * 9),
    })),
  };
}

export function sampleRecipes() {
  const m = db.sample.sampleMenu();
  return {
    canCost: true, sample: true, categories: m.categories,
    dishes: m.items.map((i) => ({ id: i.id, name: i.name, categoryId: i.categoryId, image: i.image, price: i.price, cost: RECIPES[i.id] ? costOf(RECIPES[i.id]) : null, lines: (RECIPES[i.id] ?? []).map(([item, qty]) => ({ item, qty })) })),
    stock: stockItems().map(({ id, name, unit, category, cost }) => ({ id, name, unit, category, cost })),
  };
}

export function sampleStock() {
  const items = stockItems();
  return {
    canCost: true, sample: true, items,
    value: Math.round(items.reduce((s, i) => s + Math.max(0, i.onHand) * i.cost, 0)),
    low: items.filter((i) => i.par > 0 && i.onHand <= i.par).length,
    out: items.filter((i) => i.onHand <= 0).length,
    wastedWeek: 4380, lastCount: ago(30),
    suppliers: SUPPLIERS.map(({ id, name }) => ({ id, name })),
    moves: [
      { id: 'm1', kind: 'received', qty: 20, item: 'Chicken, whole', unit: 'kg', value: 12800, at: ago(5), note: 'PO-104', who: 'Ayesha Khan' },
      { id: 'm2', kind: 'waste', qty: -1.5, item: 'Tomatoes', unit: 'kg', reason: 'spoiled', value: -270, at: ago(9), note: 'Soft, from Monday', who: 'Bilal Ahmed' },
      { id: 'm3', kind: 'waste', qty: -0.8, item: 'Beef, boneless', unit: 'kg', reason: 'cooked', value: -1320, at: ago(26), note: 'Steak sent back', who: 'Bilal Ahmed' },
      { id: 'm4', kind: 'count', qty: 6.5, expected: 9, item: 'Chicken, whole', unit: 'kg', value: -1600, at: ago(30), who: 'Ayesha Khan' },
      { id: 'm5', kind: 'count', qty: 1.2, expected: 2.6, item: 'Mozzarella', unit: 'kg', value: -2940, at: ago(30), who: 'Ayesha Khan' },
      { id: 'm6', kind: 'received', qty: 40, item: 'Basmati rice', unit: 'kg', value: 16800, at: ago(52), note: 'PO-103', who: 'Ayesha Khan' },
    ],
  };
}

export function samplePurchasing() {
  const items = stockItems();
  const line = (item, q, received) => { const s = items.find((x) => x.id === item); return { id: `${item}-${q}`, item, name: s.name, unit: s.unit, qty: q, cost: s.cost, received }; };
  const po = (id, no, status, supplierId, lines, extra = {}) => {
    const s = SUPPLIERS.find((x) => x.id === supplierId);
    return { id, no, status, supplierId, supplier: s.name, phone: s.phone, lines, total: lines.reduce((t, l) => t + (l.received ?? l.qty) * l.cost, 0), note: null, expense: status === 'received', createdAt: ago(48), ...extra };
  };
  const orders = [
    po('p6', 106, 'draft', 's2', [line('i7', 10), line('i9', 2), line('i14', 20)], { createdAt: ago(1) }),
    po('p5', 105, 'ordered', 's3', [line('i11', 5), line('i5', 10), line('i4', 25)], { expected: day(1), orderedAt: ago(20) }),
    po('p4', 104, 'received', 's1', [line('i1', 20, 20), line('i2', 8, 7.5)], { receivedAt: ago(5) }),
    po('p3', 103, 'received', 's3', [line('i4', 40, 40), line('i13', 60, 60)], { receivedAt: ago(52) }),
  ];
  return {
    sample: true, orders,
    suppliers: SUPPLIERS.map((s) => ({ ...s, items: STOCK.filter((x) => x[7] === s.id).length, open: orders.filter((o) => o.supplierId === s.id && ['draft', 'ordered'].includes(o.status)).length, spent: orders.filter((o) => o.supplierId === s.id && o.status === 'received').reduce((t, o) => t + o.total, 0) })),
    stock: items.map(({ id, name, unit, cost, par, onHand, supplierId }) => ({ id, name, unit, cost, par, onHand, supplierId })),
    open: 1, drafts: 1, spentMonth: orders.filter((o) => o.status === 'received').reduce((t, o) => t + o.total, 0), dueValue: orders[1].total,
  };
}
