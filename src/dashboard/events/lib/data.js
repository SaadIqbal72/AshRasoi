import 'server-only';
import { db } from '@/dashboard/waiter-and-cashier/lib/data';
import * as E from './sample-events';

const fix = (e) => ({ ...e, quote: e.quote == null ? null : Number(e.quote), deposit: Number(e.deposit ?? 0), guests: e.guests == null ? null : Number(e.guests) });

/** Enquiries from the website, events being planned, and the packages. With from and to: every event in that range. */
export async function getEvents(branchId, from = null, to = null) {
  const d = db.isSupabase() ? await db.rpc('dash_events', { p_branch: branchId, p_from: from, p_to: to }) : E.sampleEvents(from, to);
  return { ...d, events: d.events.map(fix) };
}

export const events = { sample: E, fix };
