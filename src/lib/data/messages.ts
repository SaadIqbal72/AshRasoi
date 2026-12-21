import 'server-only';
/** Contact messages, event enquiries and the waiting list. In static mode they are kept in memory. */
export interface GuestMessage { kind: 'order' | 'booking' | 'event' | 'feedback' | 'waitlist'; name: string; phone: string; message: string; orderNumber?: string; extra?: Record<string, string> }

const g = globalThis as unknown as { __ashMessages?: (GuestMessage & { at: string })[] };
const list = (g.__ashMessages ??= []);

export async function saveMessage(m: GuestMessage) {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' && process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { saveGuestMessage } = await import('./supabase');
    return saveGuestMessage(m);
  }
  list.push({ ...m, at: new Date().toISOString() });
}
