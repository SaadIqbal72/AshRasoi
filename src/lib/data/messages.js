import 'server-only';
/** Contact messages, event enquiries and the waiting list. In static mode they are kept in memory. */

const g = globalThis;
const list = (g.__ashMessages ??= []);

export async function saveMessage(m) {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { saveGuestMessage } = await import('./supabase');
    return saveGuestMessage(m);
  }
  list.push({ ...m, at: new Date().toISOString() });
}
