'use server';
import { revalidatePath } from 'next/cache';
import { db, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';

/**
 * Sold out, or back on the menu. The database checks the person is an owner, manager or chef.
 * Ticket steps (start cooking, ready, more time) use setStatusAction from the waiter and cashier screens.
 */
export async function setAvailableAction(itemId, available) {
  await staffContext('/dashboard/kitchen/dishes');
  const id = String(itemId ?? '').slice(0, 80);
  if (!id) return { ok: false, error: 'Pick a dish' };
  try {
    const data = db.isSupabase() ? await db.rpc('dash_set_available', { p_item: id, p_available: !!available }) : db.sample.sampleSetAvailable(id, !!available);
    ['/dashboard/kitchen', '/dashboard/kitchen/dishes', '/dashboard/pos'].forEach((p) => revalidatePath(p));
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: e.message || 'Something went wrong. Please try again.' };
  }
}
