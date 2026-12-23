'use server';
import { revalidatePath } from 'next/cache';
import { getGuest } from '@/website/lib/auth/session';
import { riderDone, riderTake } from '@/website/lib/data/tracking';

export async function takeOrderAction(number) {
  const g = await getGuest();
  if (!g) return { message: 'Please sign in again.' };
  try { await riderTake(number, g.email, g.name.split(' ')[0]); } catch (e) { return { message: e instanceof Error ? e.message : 'Could not take the order' }; }
  revalidatePath('/rider');
  return {};
}

export async function deliveredAction(number) {
  const g = await getGuest();
  if (!g) return { message: 'Please sign in again.' };
  try { await riderDone(number, g.email); } catch (e) { return { message: e instanceof Error ? e.message : 'Could not finish the order' }; }
  revalidatePath('/rider');
  return {};
}
