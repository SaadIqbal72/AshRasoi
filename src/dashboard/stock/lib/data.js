import 'server-only';
import { db, img } from '@/dashboard/waiter-and-cashier/lib/data';
import { BOSS_ROLES, STOCK_ROLES } from './options';
import * as S from './sample-stock';

/** Reading Menu, Recipes, Inventory and Purchasing: from the database, or made-up numbers in sample mode. */

const sb = () => db.isSupabase();
const n = (v) => (v == null ? null : Number(v));

export const canStock = (role) => STOCK_ROLES.includes(role);
export const canBuy = (role) => BOSS_ROLES.includes(role);

export async function getMenuAdmin(branchId) {
  const d = sb() ? await db.rpc('dash_menu_admin', { p_branch: branchId }) : S.sampleMenuAdmin();
  return {
    ...d,
    categories: d.categories.map((c) => ({ ...c, count: Number(c.count) })),
    items: d.items.map((m) => ({
      ...m, image: img(m.image), price: Number(m.price), cost: n(m.cost), sold: Number(m.sold ?? 0), recipe: Number(m.recipe ?? 0), rating: n(m.rating),
      groups: (m.groups ?? []).map((g) => ({ ...g, options: g.options.map((o) => ({ ...o, price: Number(o.price) })) })),
    })),
  };
}

export async function getRecipes(branchId) {
  const d = sb() ? await db.rpc('dash_recipes', { p_branch: branchId }) : S.sampleRecipes();
  return {
    ...d,
    dishes: d.dishes.map((m) => ({ ...m, image: img(m.image), price: Number(m.price), cost: n(m.cost), lines: m.lines.map((l) => ({ item: l.item, qty: Number(l.qty) })) })),
    stock: d.stock.map((s) => ({ ...s, cost: n(s.cost) })),
  };
}

export async function getStock(branchId) {
  const d = sb() ? await db.rpc('dash_stock', { p_branch: branchId }) : S.sampleStock();
  return {
    ...d, value: n(d.value), wastedWeek: n(d.wastedWeek), low: Number(d.low), out: Number(d.out),
    items: d.items.map((i) => ({ ...i, cost: n(i.cost), par: Number(i.par), onHand: Number(i.onHand), usedWeek: Number(i.usedWeek ?? 0), dishes: Number(i.dishes ?? 0) })),
    moves: d.moves.map((m) => ({ ...m, qty: Number(m.qty), expected: n(m.expected), value: n(m.value) })),
  };
}

export async function getPurchasing(branchId) {
  const d = sb() ? await db.rpc('dash_purchasing', { p_branch: branchId }) : S.samplePurchasing();
  const po = (o) => ({ ...o, total: Number(o.total), lines: o.lines.map((l) => ({ ...l, qty: Number(l.qty), cost: Number(l.cost), received: n(l.received) })) });
  return {
    ...d, open: Number(d.open), drafts: Number(d.drafts), spentMonth: Number(d.spentMonth), dueValue: Number(d.dueValue),
    orders: d.orders.map(po),
    suppliers: d.suppliers.map((s) => ({ ...s, items: Number(s.items), open: Number(s.open), spent: Number(s.spent) })),
    stock: d.stock.map((s) => ({ ...s, cost: Number(s.cost), par: Number(s.par), onHand: Number(s.onHand) })),
  };
}
