import 'server-only';
import { cookies } from 'next/headers';

/**
 * Bell's memory for the website chat.
 * The chat's session id lives in an httpOnly cookie, so the server (not the browser) decides which conversation this is.
 * The messages themselves are the ones bell_log_turn saves in Supabase; bell_history reads them back.
 * In sample mode (no Supabase) they are kept in this server's memory, enough to try it out locally.
 */
export const BELL_COOKIE = 'ash_bell';
export const bellCookieOptions = { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production', maxAge: 60 * 60 * 24 * 30 };
const RESTAURANT = 'ash-rasoi';
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const newBellSession = () => crypto.randomUUID();
/** The key a chat is saved under in bell_chats. */
export const bellKey = (sid) => `web-${sid}`;

/** This browser's chat session, or null when it has not chatted yet (or the cookie was tampered with). */
export async function getBellSession() {
  const v = (await cookies()).get(BELL_COOKIE)?.value ?? '';
  return ID.test(v) ? v : null;
}

const sample = globalThis.__ashBellSample ?? (globalThis.__ashBellSample = new Map());

/** The last `limit` messages of the chat, oldest first: [{ from: 'guest' | 'bell' | 'staff', text }]. */
export async function loadBellHistory(sid, limit) {
  if (!sid) return [];
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') return (sample.get(sid) ?? []).slice(-(limit ?? 20));
  try {
    const { createClient } = await import('@/global/lib/supabase/server');
    const { data, error } = await (await createClient()).rpc('bell_history', { p_restaurant: RESTAURANT, p_session: bellKey(sid), p_limit: limit ?? null });
    if (error) throw error;
    return (Array.isArray(data) ? data : []).map((m) => ({ from: ['guest', 'bell', 'staff'].includes(m.from) ? m.from : 'bell', text: String(m.text ?? ''), ...(Array.isArray(m.cards) && m.cards.length ? { cards: m.cards } : {}) }));
  } catch (e) {
    console.error('[bell history]', e?.message ?? e);
    return [];
  }
}

/** Sample mode only: what Supabase's bell_log_turn does for real. */
export function rememberSampleTurn(sid, guestText, reply, cards) {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' || !sid) return;
  const list = sample.get(sid) ?? [];
  list.push({ from: 'guest', text: guestText }, { from: 'bell', text: reply, ...(cards?.length ? { cards } : {}) });
  sample.set(sid, list.slice(-200));
}
