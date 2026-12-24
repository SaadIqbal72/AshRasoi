import 'server-only';
import { createClient } from '@/global/lib/supabase/server';

/** The signed-in guest from Supabase Auth, with the name and phone from their profile. */
export async function getSupabaseGuest() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  // '*' so the photo shows once the guest_avatars migration has run, and nothing breaks before
  const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  const meta = user.user_metadata ?? {};
  return { name: p?.full_name || meta.full_name || meta.name || (user.email ?? 'Guest').split('@')[0], email: user.email ?? '', phone: p?.phone || meta.phone || '', avatar: p?.avatar_url || meta.avatar_url || meta.picture || null, since: p?.created_at ?? user.created_at ?? null };
}
