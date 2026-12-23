'use server';
import { revalidatePath } from 'next/cache';
import { db, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { fromPk, isDate } from '@/dashboard/lib/when';
import { events } from './data';
import { KINDS } from './events';

const PATHS = ['/dashboard/events', '/dashboard/events/calendar'];
const run = async (f) => {
  try { const data = await f(); PATHS.forEach((p) => revalidatePath(p)); return { ok: true, data }; }
  catch (e) { return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; }
};
const PHONE = /^[0-9 +()-]{7,20}$/;
const UUID = /^[0-9a-f-]{36}$/i;
const num = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? null : Number(v));
const text = (v, n) => String(v ?? '').trim().slice(0, n);

/** Save an event, new or changed. From a website enquiry, that enquiry is marked as dealt with. Owners, managers and cashiers. */
export async function eventSaveAction(id, enquiryId, input) {
  const { branch } = await staffContext('/dashboard/events');
  const date = text(input?.date, 10), time = text(input?.time, 5) || '20:00';
  const p = {
    name: text(input?.name, 80), phone: text(input?.phone, 20), kind: KINDS.includes(input?.kind) ? input.kind : 'Other',
    startsAt: date ? (isDate(date) && /^\d{2}:\d{2}$/.test(time) ? fromPk(date, time) : 'bad') : null,
    hours: num(input?.hours) ?? 3, guests: num(input?.guests), area: text(input?.area, 60), packageId: text(input?.packageId, 60) || null,
    quote: num(input?.quote), deposit: num(input?.deposit) ?? 0, notes: text(input?.notes, 1000),
    stage: ['talking', 'quoted', 'booked', 'done', 'lost'].includes(input?.stage) ? input.stage : 'talking',
  };
  if (p.name.length < 2) return { ok: false, error: 'Write the guest’s name' };
  if (!PHONE.test(p.phone)) return { ok: false, error: 'Write a phone number we can call' };
  if (p.startsAt === 'bad') return { ok: false, error: 'Check the date and time' };
  if (!(p.hours >= 1 && p.hours <= 16)) return { ok: false, error: 'An event lasts between 1 and 16 hours' };
  if (p.guests != null && !(Number.isInteger(p.guests) && p.guests >= 1 && p.guests <= 2000)) return { ok: false, error: 'Guests must be 1 to 2000' };
  if ((p.quote != null && p.quote < 0) || p.deposit < 0) return { ok: false, error: 'Money cannot be below zero' };
  if (p.quote != null && p.deposit > p.quote) return { ok: false, error: 'The deposit is more than the quote' };
  const eventId = id ? String(id) : null;
  const enquiry = enquiryId ? String(enquiryId) : null;
  return run(async () => {
    if (!db.isSupabase()) return events.sample.sampleEventSave(eventId, enquiry, p);
    if (p.packageId && !UUID.test(p.packageId)) p.packageId = null;
    const json = { ...p, guests: p.guests == null ? '' : String(p.guests), quote: p.quote == null ? '' : String(p.quote), deposit: String(p.deposit), hours: String(p.hours), packageId: p.packageId ?? '', startsAt: p.startsAt ?? '' };
    return events.fix(await db.rpc('dash_event_save', { p_branch: branch.branchId, p_id: eventId, p_enquiry: enquiry && UUID.test(enquiry) ? enquiry : null, p: json }));
  });
}

/** A website enquiry that is not an event (or was answered another way). */
export async function enquiryDoneAction(id) {
  await staffContext('/dashboard/events');
  return run(() => (db.isSupabase() ? db.rpc('dash_message_done', { p_id: String(id) }) : events.sample.sampleEnquiryDone(String(id))));
}
