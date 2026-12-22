import 'server-only';
/**
 * Guest at the table. A QR code on each table opens a "visit". Everyone at the table shares it.
 * Sample mode keeps visits in memory and moves orders through the kitchen by itself.
 * Supabase mode calls the database functions open_table, get_menu, get_visit, place_order, request_service and rate_meal.
 */
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type { TMenu, TOrder, TStatus, TVisit, TCartLine } from './types';

const useSupabase = () => process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' && isSupabaseConfigured();

export class TableError extends Error { constructor(public code: string, message: string) { super(message); } }
const WORDS: Record<string, string> = {
  TABLE_NOT_FOUND: 'We do not know this code. Please ask a waiter for help.',
  VISIT_ENDED: 'This visit has ended. Scan the code on your table to start again.',
  WAIT_FOR_STAFF: 'Our staff are still checking your last orders. Please wait a moment.',
  BAD_ORDER: 'Something in your order has changed. Please check it and try again.',
  OFFLINE: 'We could not reach the restaurant. Check your internet and try again.',
};
const fail = (code: string, detail?: string): never => {
  if (code === 'SOLD_OUT') throw new TableError(code, `${detail ?? 'A dish'} has just sold out. Please take it out of your order.`);
  throw new TableError(WORDS[code] ? code : 'OFFLINE', WORDS[code] ?? WORDS.OFFLINE);
};

/* ---------- Supabase ---------- */
async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { createClient } = await import('@/lib/supabase/server');
  const supabase = await createClient();
  const { data, error } = await (supabase.rpc as unknown as (n: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>)(name, args);
  if (error) { const [code, detail] = error.message.split(':'); if (!WORDS[code] && code !== 'SOLD_OUT') console.error('[table]', name, error.message); return fail(code, detail); }
  return data as T;
}
const img = (u: string | null | undefined) => (u ? u.replace(/^\/dishes\//, '/images/menu/') : null);

/* ---------- Sample mode ---------- */
type SVisit = { key: string; token: string; table: number; area: string; status: TVisit['status']; openedAt: number; waiterAt: number | null; paid: boolean; orders: (TOrder & { at: number })[]; requests: Set<string> };
type Store = { visits: Map<string, SVisit>; byToken: Map<string, string>; nextNo: number };
const store = (): Store => {
  const g = globalThis as unknown as { __ashTable?: Store };
  return (g.__ashTable ??= { visits: new Map(), byToken: new Map(), nextNo: 1047 });
};
/** Sample codes look like test-table-7. Every table on the sample floor has one. */
export const sampleToken = (table: number) => `test-table-${table}`;

async function sampleTables() { return (await import('@/lib/data/static')).tables; }

async function sampleMenu(): Promise<TMenu> {
  const C = await import('@/lib/data/catalog');
  const lone = C.menuItems.some((m) => !m.categoryIds.some((c) => c !== 'loved'));
  return {
    categories: [...C.categories.filter((c) => c.id !== 'loved').map((c) => ({ id: c.id, name: c.label })), ...(lone ? [{ id: 'sides', name: 'Sides' }] : [])],
    items: C.menuItems.map((m) => ({
      id: m.slug, categoryId: m.categoryIds.find((c) => c !== 'loved') ?? 'sides', name: m.name, short: m.description, tags: m.tags ?? [],
      description: m.longDescription ?? m.description, price: m.sizes?.[0]?.price ?? m.price, image: m.image ?? null, minutes: m.minutes,
      available: m.isAvailable, popular: m.categoryIds.includes('loved'), rating: 0, ratings: 0,
      groups: [
        ...(m.sizes ? [{ id: `${m.slug}.size`, name: m.slug === 'grilled-beef-steak' ? 'Doneness' : 'Size', required: true,
          options: m.sizes.map((s) => ({ id: `${m.slug}.${s.id}`, name: s.label, priceChange: s.price - (m.sizes![0].price) })) }] : []),
        ...(m.extras ? [{ id: `${m.slug}.extra`, name: 'Add something', required: false, options: m.extras.map((e) => ({ id: `${m.slug}.${e.id}`, name: e.label, priceChange: e.price })) }] : []),
      ],
    })),
  };
}

// The sample kitchen: accepted after 20 s, cooking after 45 s, ready after 2 min, served after 3 min.
const STEPS: [TStatus, number][] = [['new', 0], ['accepted', 20], ['cooking', 45], ['ready', 120], ['served', 180]];
function advance(o: SVisit['orders'][number]) {
  if (o.status === 'cancelled') return o;
  const s = (Date.now() - o.at) / 1000;
  const events: TOrder['events'] = {};
  let status: TStatus = 'new';
  for (const [st, sec] of STEPS) if (s >= sec) { status = st; events[st] = new Date(o.at + sec * 1000).toISOString(); }
  return { ...o, status, events };
}
async function sampleVisitView(v: SVisit): Promise<TVisit> {
  const { branches } = await import('@/lib/data/static');
  const b = branches[0];
  const orders = v.orders.map(advance).sort((a, b) => b.at - a.at).map(({ at: _at, ...o }) => o);
  if (v.waiterAt && Date.now() - v.waiterAt > 90_000) v.waiterAt = null; // the waiter has been
  return {
    status: v.status, openedAt: new Date(v.openedAt).toISOString(), restaurant: 'Ash Rasoi', branch: b.name, address: b.address, table: v.table, area: v.area,
    waiterCalled: !!v.waiterAt, paid: v.paid, total: orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0), orders,
  };
}
const sampleVisit = (key: string, writing: boolean) => {
  const v = store().visits.get(key);
  if (!v || (writing && v.status === 'closed')) return fail('VISIT_ENDED');
  return v!;
};

/** Tables with an open visit in sample mode. The live floor map shows guests there. */
export function sampleSeatedTables(): number[] {
  return [...store().visits.values()].filter((v) => v.status !== 'closed').map((v) => v.table);
}

/* ---------- The calls the screens use ---------- */
export async function openTable(token: string): Promise<{ guestKey: string }> {
  if (useSupabase()) return rpc('open_table', { p_token: token });
  const t = (await sampleTables()).find((x) => sampleToken(x.number) === token);
  if (!t) return fail('TABLE_NOT_FOUND');
  const s = store();
  const kept = s.byToken.get(token);
  if (kept && s.visits.get(kept)?.status !== 'closed') return { guestKey: kept };
  const key = crypto.randomUUID();
  s.visits.set(key, { key, token, table: t!.number, area: t!.floorId === 'ground' ? 'Ground floor' : t!.floorId === 'first' ? 'First floor' : 'Second floor', status: 'open', openedAt: Date.now(), waiterAt: null, paid: false, orders: [], requests: new Set() });
  s.byToken.set(token, key);
  return { guestKey: key };
}

export async function getMenu(key: string): Promise<TMenu> {
  if (useSupabase()) {
    const m = await rpc<TMenu>('get_menu', { p_guest_key: key });
    return { ...m, items: m.items.map((i) => ({ ...i, price: Number(i.price), image: img(i.image), groups: i.groups.map((g) => ({ ...g, options: g.options.map((o) => ({ ...o, priceChange: Number(o.priceChange) })) })) })) };
  }
  sampleVisit(key, false);
  return sampleMenu();
}

export async function getVisit(key: string): Promise<TVisit> {
  if (useSupabase()) {
    const v = await rpc<TVisit>('get_visit', { p_guest_key: key });
    return { ...v, total: Number(v.total), orders: v.orders.map((o) => ({ ...o, total: Number(o.total), items: o.items.map((i) => ({ ...i, lineTotal: Number(i.lineTotal), image: img(i.image) })) })) };
  }
  return sampleVisitView(sampleVisit(key, false));
}

export async function placeOrder(key: string, requestId: string, lines: TCartLine[], note: string): Promise<{ orderId: string }> {
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 30) fail('BAD_ORDER');
  if (useSupabase()) return rpc('place_order', { p_guest_key: key, p_request_id: requestId, p_note: note.slice(0, 300), p_items: lines.map(({ itemId, quantity, optionIds }) => ({ itemId, quantity, optionIds })) });
  const v = sampleVisit(key, true);
  if (v.requests.has(requestId)) return { orderId: requestId };
  if (v.orders.map(advance).filter((o) => o.status === 'new').length >= 3) fail('WAIT_FOR_STAFF');
  const menu = await sampleMenu();
  const items = lines.map((l, i) => {
    const m = menu.items.find((x) => x.id === l.itemId);
    if (!m || !Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > 20) return fail('BAD_ORDER');
    if (!m!.available) return fail('SOLD_OUT', m!.name);
    const all = m!.groups.flatMap((g) => g.options.map((o) => ({ ...o, group: g })));
    const chosen = all.filter((o) => l.optionIds.includes(o.id));
    if (chosen.length !== new Set(l.optionIds).size || m!.groups.some((g) => g.required && chosen.filter((o) => o.group.id === g.id).length !== 1)) fail('BAD_ORDER');
    const unit = m!.price + chosen.reduce((s, o) => s + o.priceChange, 0);
    return { id: `${requestId}.${i}`, menuItemId: m!.id, name: m!.name, options: chosen.map((o) => o.name.split(',')[0]).join(', '), quantity: l.quantity, lineTotal: unit * l.quantity, image: m!.image, stars: null, minutes: m!.minutes };
  });
  const s = store();
  const queue = [...s.visits.values()].flatMap((x) => x.orders.map(advance)).filter((o) => ['new', 'accepted', 'cooking'].includes(o.status)).length;
  v.requests.add(requestId);
  if (v.status === 'bill_requested') v.status = 'open';
  v.orders.push({ id: requestId, no: s.nextNo++, status: 'new', note: note.trim().slice(0, 300), total: items.reduce((a, i) => a + i.lineTotal, 0),
    minutes: Math.max(...items.map((i) => i.minutes)) + Math.floor(queue / 4) * 5, placedAt: new Date().toISOString(), events: {}, at: Date.now(),
    items: items.map(({ minutes: _m, ...i }) => i) });
  return { orderId: requestId };
}

export async function requestService(key: string, kind: 'waiter' | 'bill'): Promise<void> {
  if (kind !== 'waiter' && kind !== 'bill') fail('BAD_ORDER');
  if (useSupabase()) { await rpc('request_service', { p_guest_key: key, p_kind: kind }); return; }
  const v = sampleVisit(key, true);
  if (kind === 'waiter') v.waiterAt = Date.now(); else v.status = 'bill_requested';
}

export async function rateMeal(key: string, ratings: { orderItemId: string; stars: number }[], comment: string): Promise<void> {
  const clean = (Array.isArray(ratings) ? ratings : []).filter((r) => Number.isInteger(r.stars) && r.stars >= 1 && r.stars <= 5).slice(0, 60);
  if (useSupabase()) { await rpc('rate_meal', { p_guest_key: key, p_ratings: clean, p_comment: comment.slice(0, 300) }); return; }
  const v = sampleVisit(key, false);
  for (const o of v.orders) if (advance(o).status === 'served') for (const i of o.items) { const r = clean.find((x) => x.orderItemId === i.id); if (r && !i.stars) i.stars = r.stars; }
}

/** Sample mode only: the waiter takes the payment and frees the table, so the next guests can scan. */
export async function sampleCloseTable(token: string) {
  const s = store(); const key = s.byToken.get(token); const v = key && s.visits.get(key);
  if (v) { v.status = 'closed'; v.paid = true; }
}
