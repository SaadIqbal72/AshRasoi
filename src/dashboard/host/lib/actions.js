'use server';
import { revalidatePath } from 'next/cache';
import { db, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { fromPk, isDate } from '@/dashboard/lib/when';
import { host } from './data';

/** Seating opens a table, so the floor and the till screens need to refresh too. */
const PATHS = ['/dashboard/host', '/dashboard/host/bookings', '/dashboard/live-tables', '/dashboard/live-tables/orders', '/dashboard/pos'];
const run = async (f) => {
  try { const data = await f(); PATHS.forEach((p) => revalidatePath(p)); return { ok: true, data }; }
  catch (e) { return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; }
};
const PHONE = /^[0-9 +()-]{7,20}$/;
const STEPS = ['confirmed', 'seated', 'no_show', 'cancelled', 'completed'];
const CHANNELS = ['phone', 'whatsapp', 'walk_in'];
const int = (v) => (v === '' || v == null ? null : Math.round(Number(v)));
const text = (v, n) => String(v ?? '').trim().slice(0, n);

/** A booking taken by staff, on the phone, WhatsApp or at the door. */
export async function bookAction(input) {
  const { branch } = await staffContext('/dashboard/host');
  const a = { table: int(input?.table), date: text(input?.date, 10), time: text(input?.time, 5), party: int(input?.party), name: text(input?.name, 80), phone: text(input?.phone, 20),
    occasion: text(input?.occasion, 40), notes: text(input?.notes, 500), channel: CHANNELS.includes(input?.channel) ? input.channel : 'phone' };
  if (a.name.length < 2) return { ok: false, error: 'Write the guest’s name' };
  if (!PHONE.test(a.phone)) return { ok: false, error: 'Write a phone number we can call' };
  if (!(a.party >= 1 && a.party <= 40)) return { ok: false, error: 'How many guests? 1 to 40' };
  if (!a.table) return { ok: false, error: 'Pick a table' };
  if (!isDate(a.date) || !/^\d{2}:\d{2}$/.test(a.time)) return { ok: false, error: 'Pick a date and a time' };
  const startsAt = fromPk(a.date, a.time);
  return run(() => (db.isSupabase()
    ? db.rpc('dash_book', { p_branch: branch.branchId, p_table: a.table, p_starts_at: startsAt, p_party: a.party, p_name: a.name, p_phone: a.phone, p_occasion: a.occasion || null, p_notes: a.notes || null, p_channel: a.channel })
    : host.sample.sampleBook({ ...a, startsAt })));
}

/** Confirm, seat, no show, cancel, guests left. Can also move the booking to another table, time or party size first. */
export async function bookingStepAction(id, status, change = {}) {
  await staffContext('/dashboard/host');
  if (status && !STEPS.includes(status)) return { ok: false, error: 'Unknown step' };
  const c = { table: int(change.table), party: int(change.party), startsAt: change.date && change.time ? (isDate(change.date) && /^\d{2}:\d{2}$/.test(change.time) ? fromPk(change.date, change.time) : 'bad') : null };
  if (c.startsAt === 'bad') return { ok: false, error: 'Pick a date and a time' };
  return run(() => (db.isSupabase()
    ? db.rpc('dash_booking_set', { p_id: String(id), p_status: status || null, p_table: c.table, p_starts_at: c.startsAt, p_party: c.party })
    : host.sample.sampleBookingSet(String(id), status, { table: c.table ?? undefined, startsAt: c.startsAt ?? undefined, party: c.party ?? undefined })));
}

/** Walk-in on the waiting list. With a table, they are seated straight away. With a website message, that message is marked done. */
export async function waitAddAction(input) {
  const { branch } = await staffContext('/dashboard/host');
  const a = { name: text(input?.name, 80), phone: text(input?.phone, 20), party: int(input?.party), quoted: int(input?.quoted) ?? 15, note: text(input?.note, 200), source: ['walk_in', 'phone', 'website'].includes(input?.source) ? input.source : 'walk_in' };
  const table = int(input?.table), messageId = input?.messageId ? String(input.messageId) : null;
  if (!(a.party >= 1 && a.party <= 40)) return { ok: false, error: 'How many guests? 1 to 40' };
  if (a.phone && !PHONE.test(a.phone)) return { ok: false, error: 'Check the phone number' };
  if (!(a.quoted >= 0 && a.quoted <= 240)) return { ok: false, error: 'Wait must be 0 to 240 minutes' };
  return run(async () => {
    const w = db.isSupabase()
      ? await db.rpc('dash_wait_add', { p_branch: branch.branchId, p_name: a.name, p_phone: a.phone || null, p_party: a.party, p_quoted: a.quoted, p_note: a.note, p_source: a.source })
      : host.sample.sampleWaitAdd(a);
    if (messageId) await (db.isSupabase() ? db.rpc('dash_message_done', { p_id: messageId }) : host.sample.sampleMessageDone(messageId));
    if (!table) return w;
    return db.isSupabase() ? db.rpc('dash_wait_set', { p_id: w.id, p_status: 'seated', p_table: table }) : host.sample.sampleWaitSet(w.id, 'seated', table);
  });
}

/** Called (their table is ready), back to waiting, seated at a table, or left. */
export async function waitStepAction(id, status, table) {
  await staffContext('/dashboard/host');
  if (!['called', 'waiting', 'seated', 'left'].includes(status)) return { ok: false, error: 'Unknown step' };
  if (status === 'seated' && !int(table)) return { ok: false, error: 'Pick a table' };
  return run(() => (db.isSupabase() ? db.rpc('dash_wait_set', { p_id: String(id), p_status: status, p_table: int(table) }) : host.sample.sampleWaitSet(String(id), status, int(table))));
}

/** A waiting-list request from the website was dealt with (called back, or added to the list). */
export async function messageDoneAction(id) {
  await staffContext('/dashboard/host');
  return run(() => (db.isSupabase() ? db.rpc('dash_message_done', { p_id: String(id) }) : host.sample.sampleMessageDone(String(id))));
}
