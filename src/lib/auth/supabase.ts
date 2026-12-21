import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { Guest } from './session';

/** The signed-in guest from Supabase Auth, with the name and phone from their profile. */
export async function getSupabaseGuest(): Promise<Guest | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: p } = await supabase.from('profiles').select('full_name, phone').eq('id', user.id).maybeSingle();
  const meta = user.user_metadata ?? {};
  const avatar = [meta.avatar_url, meta.picture].find((x): x is string => typeof x === 'string' && /^https:\/\//.test(x));
  return { name: p?.full_name || meta.full_name || meta.name || (user.email ?? 'Guest').split('@')[0], email: user.email ?? '', phone: p?.phone || meta.phone || '', avatar, since: user.created_at };
}
