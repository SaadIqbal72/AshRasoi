import 'server-only';
/**
 * Orders and bookings. In static mode they live in server memory (they reset when the server restarts).
 * In Supabase mode the same functions save to the database.
 */
import { menuItems } from '@/global/lib/data/catalog';
import { totals } from '@/website/lib/pricing';
import { sampleOrders, sampleBookings } from './samples';

const useSupabase = () => process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' && !!process.env.NEXT_PUBLIC_SUPABASE_URL;
const branchSlug = () => process.env.NEXT_PUBLIC_DEFAULT_BRANCH ?? 'gulberg';

const g = globalThis;
const store = g.__ashStore ??= {
  orders: new Map(sampleOrders.map((o) => [o.number, o])), bookings: new Map(sampleBookings.map((b) => [b.number, b])), nextOrder: 1288, nextBooking: 2042,
};

/** Rebuild every line from the menu, so the price always comes from us, never from the browser. */
export function priceLines(input) {
  return input.map((l) => {
    const m = menuItems.find((x) => x.slug === l.slug);
    if (!m || !m.isAvailable) throw new Error(`${m?.name ?? 'A dish'} is not available right now.`);
    const size = m.sizes?.find((s) => s.id === l.sizeId) ?? m.sizes?.[0];
    const extras = m.extras?.filter((e) => l.extraIds?.includes(e.id)) ?? [];
    const options = [size?.label, ...extras.map((e) => e.label), l.note && `note: ${l.note.slice(0, 120)}`].filter(Boolean).join(', ');
    const q = Math.max(1, Math.min(20, Math.round(l.quantity)));
    return { key: `${m.slug}|${options}`, slug: m.slug, name: m.name, image: m.image, options, quantity: q,
      unitPrice: (size?.price ?? m.price) + extras.reduce((s, e) => s + e.price, 0), sizeId: size?.id, extraIds: extras.map((e) => e.id) };
  });
}

import { addMinutes } from '@/website/lib/time';
export { addMinutes };

const clock = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });

export async function placeOrder(input, branchName) {
  if (useSupabase()) {
    const { savePlacedOrder } = await import('./supabase');
    return savePlacedOrder(input, input.branch ?? branchSlug());
  }
  const lines = priceLines(input.lines);
  const t = totals(lines, input.service, input.code);
  const now = new Date();
  const mins = input.service === 'delivery' ? 40 : input.service === 'pickup' ? 25 : 20;
  const eta = new Date(now.getTime() + mins * 60000);
  const order = {
    number: `A ${store.nextOrder++}`, branchName, service: input.service, lines, code: t.discount ? input.code?.toUpperCase() : undefined, totals: t,
    payment: input.payment, paymentStatus: input.payment === 'card' || input.payment === 'wallet' ? 'pending' : 'unpaid', table: input.table, channel: input.channel ?? 'website', customer: { name: input.name, phone: input.phone, email: input.email },
    address: input.address, riderNote: input.riderNote, placedAt: now.toISOString(), stage: 'received',
    etaText: input.when === 'later' && input.laterTime ? `Scheduled for ${input.laterTime}` : input.service === 'delivery' ? `At your door around ${clock(eta)}` : input.service === 'pickup' ? `Ready to pick up around ${clock(eta)}` : `On your table around ${clock(eta)}`,
    timeline: [
      { stage: 'received', label: 'Order received', at: clock(now) },
      { stage: 'cooking', label: 'On the fire' },
      ...(input.service === 'delivery' ? [{ stage: 'on_the_way', label: 'On the way' }, { stage: 'delivered', label: 'At your door', at: `About ${clock(eta)}` }]
        : [{ stage: 'ready', label: input.service === 'pickup' ? 'Ready to pick up' : 'Served at your table', at: `About ${clock(eta)}` }]),
    ],
  };
  store.orders.set(order.number, order);
  return order;
}

export async function getOrder(number, pin) {
  if (useSupabase()) {
    const { fetchOrder } = await import('./supabase');
    return fetchOrder(number, pin);
  }
  const o = store.orders.get(number);
  return o ? withProgress(o) : null;
}

/** Sample mode only: move a new order forward with the clock, so tracking looks alive. */
function withProgress(o) {
  if (sampleOrders.some((s) => s.number === o.number) || o.riderLocked) return o;
  const placed = new Date(o.placedAt), min = (Date.now() - placed.getTime()) / 60000;
  const steps = o.service === 'delivery' ? ['received', 'cooking', 'on_the_way', 'delivered'] : ['received', 'cooking', 'ready'];
  const marks = o.service === 'delivery' ? [0, 3, 22, 40] : [0, 3, 20];
  let i = 0; marks.forEach((m, k) => { if (min >= m) i = k; });
  const at = (m) => clock(new Date(placed.getTime() + m * 60000));
  return { ...o, stage: steps[i], rider: o.service === 'delivery' && i >= 2 ? { name: 'Bilal', phone: '0300 555 0170' } : undefined,
    timeline: o.timeline.map((t, k) => ({ ...t, at: k <= i ? at(marks[k]) : t.at })) };
}

export const normaliseOrderNumber = (raw) => {
  const n = raw.replace(/[^0-9]/g, '');
  return n ? `A ${n}` : '';
};

export async function saveBooking(input, info) {
  if (useSupabase()) {
    const { saveReservation } = await import('./supabase');
    return saveReservation(input, branchSlug());
  }
  if (info.taken || [...store.bookings.values()].some((b) => b.table === input.table && b.time === input.time && b.dateText === input.date)) return { ok: false, reason: 'taken' };
  if (input.guests > info.seats) return { ok: false, reason: 'too_many' };
  const booking = {
    number: String(store.nextBooking++), branchName: info.branchName, table: input.table, floorName: info.floorName, area: info.area,
    dateText: input.date, time: input.time, guests: input.guests, name: input.name, phone: input.phone, email: input.email,
    occasion: input.occasion, note: input.note, channel: input.channel ?? 'website',
    holdUntil: addMinutes(input.time, 15),
  };
  store.bookings.set(booking.number, booking);
  return { ok: true, booking };
}

export async function getBooking(number, pin) {
  if (useSupabase()) {
    const { fetchReservation } = await import('./supabase');
    return fetchReservation(number, pin);
  }
  return store.bookings.get(number) ?? null;
}

export async function listAccount() {
  if (useSupabase()) {
    const { fetchMyAccount } = await import('./supabase');
    return fetchMyAccount();
  }
  return { orders: [...store.orders.values()].sort((a, b) => b.placedAt.localeCompare(a.placedAt)), bookings: [...store.bookings.values()].reverse() };
}

/* ---------- online payments (test mode until a payment company is connected) ---------- */

const pays = (globalThis.__ashPays ??= new Map());

export async function startPayment(number, pin) {
  if (useSupabase()) return (await import('./supabase')).rpcStartPayment(number, pin);
  const o = store.orders.get(number);
  if (!o || o.customer.phone.replace(/\D/g, '').slice(-4) !== pin) throw new Error('Order not found');
  if (o.payment !== 'card' && o.payment !== 'wallet') throw new Error('This order is not paid online');
  if (o.paymentStatus === 'paid') throw new Error('This order is already paid');
  for (const p of pays.values()) if (p.order === number && p.status === 'pending') p.status = 'failed';
  const paymentId = crypto.randomUUID();
  pays.set(paymentId, { order: number, amount: o.totals.total, status: 'pending' });
  o.paymentStatus = 'pending';
  return { paymentId, amount: o.totals.total, method: o.payment };
}

export async function finishTestPayment(paymentId, success) {
  if (useSupabase()) return (await import('./supabase')).rpcFinishTestPayment(paymentId, success);
  const p = pays.get(paymentId);
  if (!p) throw new Error('Payment not found');
  if (p.status !== 'pending') return p.status;
  p.status = success ? 'paid' : 'failed';
  const o = store.orders.get(p.order); if (o) o.paymentStatus = p.status;
  return p.status;
}

export async function switchToCash(number, pin) {
  if (useSupabase()) return (await import('./supabase')).rpcSwitchToCash(number, pin);
  const o = store.orders.get(number);
  if (!o || o.customer.phone.replace(/\D/g, '').slice(-4) !== pin) throw new Error('Order not found');
  if (o.paymentStatus === 'paid') throw new Error('This order is already paid');
  o.payment = o.service === 'dine_in' ? 'pay_at_table' : 'cod'; o.paymentStatus = 'unpaid';
}

/* ---------- saved addresses, per account ---------- */

const addrs = (globalThis.__ashAddr ??= new Map([
  ['amna@example.com', [{ id: 'home', label: 'Home', line: 'Street 12, DHA Phase 5', icon: 'home'}, { id: 'office', label: 'Office', line: 'Main Boulevard, Gulberg', icon: 'office'}]],
]));

export async function listAddresses(email) {
  if (useSupabase()) return (await import('./supabase')).fetchAddresses();
  return addrs.get(email) ?? [];
}

export async function saveAddress(email, label, line) {
  if (useSupabase()) return (await import('./supabase')).insertAddress(label, line);
  const list = addrs.get(email) ?? [];
  const same = list.find((a) => a.line.toLowerCase() === line.toLowerCase());
  if (same) return same.id;
  const id = `a${Date.now()}`;
  addrs.set(email, [...list, { id, label, line, icon: /office|work/i.test(label) ? 'office' : 'home' }]);
  return id;
}

/* ---------- rider steps in sample mode ---------- */
export async function markOnTheWay(number, riderName) {
  const o = store.orders.get(number);
  if (!o) throw new Error('Order not found');
  if ((o.payment === 'card' || o.payment === 'wallet') && o.paymentStatus !== 'paid') throw new Error('This order is not paid yet');
  o.stage = 'on_the_way'; o.rider = { name: riderName, phone: o.rider?.phone ?? '' }; o.riderLocked = true;
  const t = o.timeline.find((x) => x.stage === 'on_the_way'); if (t) t.at = clock(new Date());
}
export async function markDelivered(number) {
  const o = store.orders.get(number);
  if (!o) throw new Error('Order not found');
  o.stage = 'delivered'; o.riderLocked = true; if (o.payment === 'cod') o.paymentStatus = 'paid';
  const t = o.timeline.find((x) => x.stage === 'delivered'); if (t) t.at = clock(new Date());
}
