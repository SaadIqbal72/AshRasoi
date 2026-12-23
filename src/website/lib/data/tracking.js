import 'server-only';
/**
 * Live rider tracking.
 * Supabase mode: the rider's phone saves its GPS position, the guest's map reads it every 5 seconds.
 * Sample mode: positions live in memory; if no rider has shared a position yet, the rider is
 * moved along the road from the kitchen to the guest by the clock, so the map can be tried.
 */
import { getOrder } from './orders';

const useSupabase = () => process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' && !!process.env.NEXT_PUBLIC_SUPABASE_URL;

export const KITCHENS = { gulberg: { lat: 31.5161, lng: 74.3511 }, 'dha-phase-5': { lat: 31.4627, lng: 74.4093 }, 'johar-town': { lat: 31.4697, lng: 74.2728 } };
/** Used in sample mode when the guest did not share their location: Street 12, DHA Phase 5 (about) */
const SAMPLE_DROPOFF = { lat: 31.4805, lng: 74.3985 };

const mem = (globalThis.__ashTrack ??= { drop: new Map(), pos: new Map(), taken: new Map() });
const pin = (phone) => phone.replace(/\D/g, '').slice(-4);

export async function setDropoff(number, p, at) {
  if (!(Math.abs(at.lat) <= 90 && Math.abs(at.lng) <= 180)) return;
  if (useSupabase()) {
    const { createClient } = await import('@/global/lib/supabase/server');
    const s = await createClient();
    await s.rpc('set_order_dropoff', { p_restaurant: process.env.NEXT_PUBLIC_RESTAURANT_SLUG ?? 'ash-rasoi', p_order_no: Number(number.replace(/\D/g, '')), p_phone_last4: p, p_lat: at.lat, p_lng: at.lng });
    return;
  }
  mem.drop.set(number, at);
}

export async function getRiderView(number, p) {
  if (useSupabase()) {
    const { createClient } = await import('@/global/lib/supabase/server');
    const s = await createClient();
    const { data, error } = await s.rpc('get_rider_location', { p_restaurant: process.env.NEXT_PUBLIC_RESTAURANT_SLUG ?? 'ash-rasoi', p_order_no: Number(number.replace(/\D/g, '')), p_phone_last4: p });
    if (error || !data) return null;
    const d = data;
    return {
      status: d.status, riderName: d.rider_name ?? undefined, dropoff: d.dropoff,
      kitchen: d.kitchen?.lat != null && d.kitchen.lng != null ? { lat: d.kitchen.lat, lng: d.kitchen.lng } : null,
      rider: d.rider ? { lat: d.rider.lat, lng: d.rider.lng, heading: d.rider.heading ?? undefined, updatedAt: d.rider.updated_at, fresh: d.rider.fresh } : null,
    };
  }
  const o = await getOrder(number, p);
  if (!o || pin(o.customer.phone) !== p) return null;
  const kitchen = KITCHENS[Object.keys(KITCHENS).find((k) => o.branchName.toLowerCase().includes(k.split('-')[0])) ?? 'gulberg'];
  const dropoff = mem.drop.get(number) ?? (o.service === 'delivery' ? SAMPLE_DROPOFF : null);
  const real = mem.pos.get(number);
  let rider = null;
  if (real) rider = { lat: real.lat, lng: real.lng, heading: real.heading, updatedAt: new Date(real.at).toISOString(), fresh: Date.now() - real.at < 120000 };
  else if (o.stage === 'on_the_way' && dropoff) {
    // sample: ride from the kitchen to the guest over 18 minutes after the rider left
    const left = new Date(o.placedAt).getTime() + 22 * 60000;
    const k = Math.max(0, Math.min(1, (Date.now() - left) / (18 * 60000)));
    rider = { lat: kitchen.lat + (dropoff.lat - kitchen.lat) * k, lng: kitchen.lng + (dropoff.lng - kitchen.lng) * k, updatedAt: new Date().toISOString(), fresh: true, simulated: true };
  }
  return { status: o.stage, riderName: o.rider?.name ?? (mem.taken.get(number) ? 'Your rider' : undefined), kitchen, dropoff, rider };
}

/* ---------- rider app ---------- */

async function supa() { const { createClient } = await import('@/global/lib/supabase/server'); return createClient(); }
const R = () => process.env.NEXT_PUBLIC_RESTAURANT_SLUG ?? 'ash-rasoi';

export async function riderOrders(riderId) {
  if (useSupabase()) {
    const { data, error } = await (await supa()).rpc('rider_orders', { p_restaurant: R() });
    if (error) throw new Error(error.message);
    return data
      .map((o) => ({ number: `A ${o.order_no}`, status: o.status, name: o.name, phone: o.phone, address: o.address ?? undefined, riderNote: o.rider_note ?? undefined, total: Number(o.total), payment: o.payment, paid: o.payment_status === 'paid', mine: o.mine, dropoff: o.dropoff_lat != null && o.dropoff_lng != null ? { lat: o.dropoff_lat, lng: o.dropoff_lng } : null }));
  }
  const { listAccount } = await import('./orders');
  const all = (await listAccount()).orders.filter((o) => o.service === 'delivery' && o.stage !== 'delivered' && o.stage !== 'cancelled');
  return all.filter((o) => !mem.taken.get(o.number) || mem.taken.get(o.number) === riderId).map((o) => ({
    number: o.number, status: o.stage, name: o.customer.name, phone: o.customer.phone, address: o.address, riderNote: o.riderNote, total: o.totals.total,
    payment: o.payment, paid: o.paymentStatus === 'paid', mine: mem.taken.get(o.number) === riderId, dropoff: mem.drop.get(o.number) ?? SAMPLE_DROPOFF,
  }));
}

export async function riderTake(number, riderId, riderName) {
  if (useSupabase()) { const { error } = await (await supa()).rpc('rider_take_order', { p_restaurant: R(), p_order_no: Number(number.replace(/\D/g, '')) }); if (error) throw new Error(error.message); return; }
  const cur = mem.taken.get(number);
  if (cur && cur !== riderId) throw new Error('Another rider has this order');
  mem.taken.set(number, riderId);
  const { markOnTheWay } = await import('./orders');
  await markOnTheWay(number, riderName);
}

export async function riderMove(number, riderId, at) {
  if (useSupabase()) {
    const { error } = await (await supa()).rpc('rider_update_location', { p_restaurant: R(), p_order_no: Number(number.replace(/\D/g, '')), p_lat: at.lat, p_lng: at.lng, p_heading: at.heading ?? undefined, p_speed: at.speed ?? undefined, p_accuracy: at.accuracy ?? undefined });
    if (error) throw new Error(error.message);
    return;
  }
  if (mem.taken.get(number) !== riderId) throw new Error('This is not your order');
  mem.pos.set(number, { lat: at.lat, lng: at.lng, heading: at.heading, at: Date.now(), rider: riderId });
}

export async function riderDone(number, riderId) {
  if (useSupabase()) { const { error } = await (await supa()).rpc('rider_delivered', { p_restaurant: R(), p_order_no: Number(number.replace(/\D/g, '')) }); if (error) throw new Error(error.message); return; }
  if (mem.taken.get(number) !== riderId) throw new Error('This is not your order');
  mem.pos.delete(number);
  const { markDelivered } = await import('./orders');
  await markDelivered(number);
}
