import 'server-only';
import { cookies } from 'next/headers';

/**
 * Sample sign in while Supabase is off: a cookie with the guest's name and email.
 * In Supabase mode, Supabase Auth replaces this (see lib/auth/supabase.ts).
 */
/** avatar: photo URL (from Google), if any. since: when the account was made, to greet new guests. */
export type Guest = { name: string; email: string; phone: string; avatar?: string; since?: string };
const KEY = 'ash_guest';

export async function getGuest(): Promise<Guest | null> {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { getSupabaseGuest } = await import('./supabase');
    return getSupabaseGuest();
  }
  try { return JSON.parse((await cookies()).get(KEY)?.value ?? 'null'); } catch { return null; }
}

export async function setSampleGuest(g: Guest, remember: boolean) {
  (await cookies()).set(KEY, JSON.stringify(g), { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production', ...(remember ? { maxAge: 60 * 60 * 24 * 30 } : {}) });
}
export async function clearSampleGuest() { (await cookies()).delete(KEY); }
