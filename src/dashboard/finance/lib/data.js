import 'server-only';
import { db, img } from '@/dashboard/waiter-and-cashier/lib/data';
import * as F from './sample-finance';

/** Only owners and managers see money. */
export const canSee = (role) => role === 'owner' || role === 'manager';

const num = (v) => (v == null ? null : Number(v));
const sb = () => db.isSupabase();

export async function getAnalytics(branchId, weeks) {
  const d = sb() ? await db.rpc('dash_fin_analytics', { p_branch: branchId, p_weeks: weeks }) : F.sampleAnalytics(weeks);
  return { ...d, sales: num(d.sales), prevSales: num(d.prevSales), series: d.series.map((w) => ({ ...w, sales: num(w.sales), before: num(w.before) })) };
}

export async function getSales(branchId, days) {
  const d = sb() ? await db.rpc('dash_fin_sales', { p_branch: branchId, p_days: days }) : F.sampleSales(days);
  return {
    ...d, sales: num(d.sales), prevSales: num(d.prevSales),
    best: d.best ? { ...d.best, sales: num(d.best.sales) } : null,
    byDay: d.byDay.map((x) => ({ ...x, sales: num(x.sales) })),
    sellers: d.sellers.map((x) => ({ ...x, image: img(x.image), sold: num(x.sold), sales: num(x.sales) })),
  };
}

export async function getExpenses(branchId, day) {
  const d = sb() ? await db.rpc('dash_expenses', { p_branch: branchId, p_day: day }) : F.sampleExpenses(day);
  return {
    ...d, total: num(d.total), unpaid: num(d.unpaid),
    byCategory: Object.fromEntries(Object.entries(d.byCategory ?? {}).map(([k, v]) => [k, num(v)])),
    byDay: d.byDay.map((x) => ({ ...x, amount: num(x.amount) })),
    list: d.list.map((e) => ({ ...e, amount: num(e.amount), receipt: !!e.receipt })),
  };
}

const lines = (o) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, num(v) ?? 0]));
export async function getPnl(branchId, month) {
  const d = sb() ? await db.rpc('dash_fin_pnl', { p_branch: branchId, p_month: month }) : F.samplePnl(month);
  return { ...d, now: lines(d.now), before: lines(d.before), six: d.six.map((x) => ({ ...x, sales: num(x.sales), profit: num(x.profit) })) };
}

export async function getTeamReport(branchId, month) {
  const d = sb() ? await db.rpc('dash_fin_team', { p_branch: branchId, p_month: month }) : F.sampleTeam(month);
  return { ...d, sales: num(d.sales), salaries: num(d.salaries), people: d.people.map((p) => ({ ...p, hours: num(p.hours), overtime: num(p.overtime), rating: num(p.rating) })) };
}

export async function getProducts(branchId, days) {
  const d = sb() ? await db.rpc('dash_fin_products', { p_branch: branchId, p_days: days }) : F.sampleProducts(days);
  return { ...d, dishes: d.dishes.map((x) => ({ ...x, image: img(x.image), price: num(x.price), cost: num(x.cost), sold: num(x.sold), sales: num(x.sales) })) };
}

/** Stock is not counted in the app yet, so only sample mode has an inventory report. */
/** Null until the branch keeps a stock list (Inventory screen). Gap cost is what the missing amount was worth. */
export async function getInventory(branchId, month) {
  if (!sb()) return F.sampleInventory(month);
  const d = await db.rpc('dash_fin_inventory', { p_branch: branchId, p_month: month });
  if (!d.tracked) return null;
  return {
    ...d, used: num(d.used), sales: num(d.sales), wasted: num(d.wasted), missing: num(d.missing), goal: d.goal == null ? null : num(d.goal), stockDays: d.stockDays == null ? null : num(d.stockDays),
    weeks: d.weeks.map((w) => ({ ...w, used: num(w.used), bought: num(w.bought) })),
    why: { spoiled: num(d.why?.spoiled) ?? 0, cooked: num(d.why?.cooked) ?? 0, left: num(d.why?.left) ?? 0 },
    gaps: d.gaps.map((g) => ({ item: g.item, unit: g.unit, should: num(g.should), counted: num(g.counted), cost: Math.round((num(g.should) - num(g.counted)) * num(g.cost)) })),
  };
}

export const finance = { sample: F };
