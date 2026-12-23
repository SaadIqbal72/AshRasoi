import 'server-only';
import { db } from '@/dashboard/waiter-and-cashier/lib/data';
import * as H from './sample-host';

/** Tonight at the host stand: bookings, the waiting list, waiting-list requests from the website. */
export async function getHost(branchId) {
  return db.isSupabase() ? db.rpc('dash_host', { p_branch: branchId }) : H.sampleHost();
}

/** Bookings from one moment to another (at most about two months), with an optional search. */
export async function getBookings(branchId, from, to, q = '') {
  return db.isSupabase() ? db.rpc('dash_reservations', { p_branch: branchId, p_from: from, p_to: to, p_search: q }) : H.sampleReservations(from, to, q);
}

export const host = { sample: H };
