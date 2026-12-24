import 'server-only';
import { cookies } from 'next/headers';

/**
 * Sample sign in while Supabase is off: a cookie with the guest's name and email.
 * In Supabase mode, Supabase Auth replaces this (see lib/auth/supabase.js).
 */
const KEY = 'ash_guest';

export async function getGuest() {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { getSupabaseGuest } = await import('./supabase');
    return getSupabaseGuest();
  }
  try {
    const jar = await cookies();
    const g = JSON.parse(jar.get(KEY)?.value ?? 'null');
    return g ? { ...g, avatar: jar.get(PHOTO)?.value || null } : null;
  } catch { return null; }
}

/** Sample mode keeps a small photo (a data URL under 4 KB) in its own cookie. */
const PHOTO = 'ash_guest_photo';
export async function setSamplePhoto(dataUrl) {
  const jar = await cookies();
  if (!dataUrl) { jar.delete(PHOTO); return; }
  jar.set(PHOTO, dataUrl, { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 30 });
}

export async function setSampleGuest(g, remember) {
  (await cookies()).set(KEY, JSON.stringify(g), { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production', ...(remember ? { maxAge: 60 * 60 * 24 * 30 } : {}) });
}
export async function clearSampleGuest() { const jar = await cookies(); jar.delete(KEY); jar.delete(PHOTO); }
