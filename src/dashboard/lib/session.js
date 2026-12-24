import 'server-only';
import { cookies } from 'next/headers';
import { isSupabase } from './mode';
import { SAMPLE_PLACES, SAMPLE_STAFF } from './sample';

const COOKIE = { httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.NODE_ENV === 'production' };
export const cookieOptions = (days) => ({ ...COOKIE, ...(days ? { maxAge: days * 86400 } : {}) });

/** The person signed in on this device (owner, manager or the account of a shared till). */
export async function getStaffUser() {
  if (isSupabase()) {
    const { dashClient } = await import('./supabase');
    const supabase = await dashClient();
    const { data } = await supabase.auth.getUser();
    const u = data?.user;
    if (!u) return null;
    const meta = u.user_metadata ?? {};
    return { id: u.id, email: u.email ?? '', phone: u.phone ?? meta.phone ?? '', name: meta.full_name || meta.name || (u.email ?? '').split('@')[0], photo: meta.avatar_url || meta.picture || null, requestedRole: meta.requested_role || 'owner', confirmed: !!(u.email_confirmed_at || u.phone_confirmed_at) };
  }
  try { const u = JSON.parse((await cookies()).get('dash-sample-user')?.value ?? 'null'); return u ? { requestedRole: 'owner', ...u } : null; } catch { return null; }
}

/** Restaurants and branches this person works at. */
export async function getPlaces() {
  if (!isSupabase()) {
    const u = await getStaffUser();
    if (!u) return [];
    try { const own = JSON.parse((await cookies()).get('dash-sample-own')?.value ?? 'null'); if (own) return [own, ...SAMPLE_PLACES]; } catch { /* ignore */ }
    return SAMPLE_PLACES;
  }
  const { dashClient } = await import('./supabase');
  const supabase = await dashClient();
  const { data, error } = await supabase.rpc('dash_my_places');
  if (error) { console.error('[dashboard places]', error.message); return []; }
  return data ?? [];
}

/** The branch picked on "Where are you working today?". */
export async function getBranch(places) {
  const id = (await cookies()).get('dash-branch')?.value;
  const list = places ?? (await getPlaces());
  return list.find((p) => p.branchId === id) ?? (list.length === 1 ? list[0] : null);
}

/** Who is using a shared till right now, after their PIN. Only for showing names; the database checks the account. */
export async function getOperator() {
  try { return JSON.parse((await cookies()).get('dash-operator')?.value ?? 'null'); } catch { return null; }
}

export async function getBranchStaff(branchId) {
  if (!isSupabase()) return SAMPLE_STAFF.map(({ pin, ...s }) => s);
  const { dashClient } = await import('./supabase');
  const supabase = await dashClient();
  const { data, error } = await supabase.rpc('dash_branch_staff', { p_branch: branchId });
  if (error) { console.error('[dashboard staff]', error.message); return []; }
  return data ?? [];
}
