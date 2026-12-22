import 'server-only';
import { headers } from 'next/headers';
import { createClient } from '@/lib/supabase/server';
import { supabaseKey, supabaseUrl } from '@/lib/supabase/config';

/** Where Supabase sends people back to after an email link or Google. */
async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const h = await headers();
  return `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`;
}

// Each returns an error message for the guest, or null when it worked.
export async function supabaseSignIn(email: string, password: string): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (!error) return null;
  if (/confirm/i.test(error.message)) return 'Please confirm your email first. We sent you a link when you signed up.';
  return 'The email or password is wrong. Check both and try again.';
}

export async function supabaseSignUp(email: string, password: string, name: string, phone: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, phone }, emailRedirectTo: `${await siteUrl()}/auth/callback?next=/account` } });
  if (error) {
    const code = (error as { code?: string }).code ?? '';
    if (code === 'user_already_exists' || /registered|exists/i.test(error.message)) return 'This email already has an account. Sign in instead.';
    if (code === 'email_address_invalid') return 'This email is not accepted. Please use your own real email address.';
    if (code === 'over_email_send_rate_limit' || error.status === 429) return 'Too many sign ups in a short time. Please wait a few minutes and try again.';
    if (code === 'signup_disabled') return 'New accounts are switched off right now. Please call us to book.';
    if (code === 'weak_password' || /password/i.test(error.message)) return 'Pick a stronger password, at least 8 characters with letters and numbers.';
    console.error('[sign up]', code, error.message);
    return 'We could not create the account. Please try again.';
  }
  if (!data.session) return 'Almost done. We sent you an email, open the link in it to finish.';
  return null;
}

export async function supabaseSignOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
}

export async function supabaseResetPassword(email: string) {
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await siteUrl()}/auth/callback?next=/new-password` });
}

export async function supabaseNewPassword(password: string): Promise<string | null> {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  return error ? 'We could not change the password. Open the link from the email again.' : null;
}

export async function supabaseSaveProfile(name: string, phone: string): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'Please sign in again.';
  const { error } = await supabase.from('profiles').update({ full_name: name, phone }).eq('id', user.id);
  return error ? 'We could not save your details. Please try again.' : null;
}

/** True when Google is switched on in Supabase (Authentication, Sign In / Providers). */
async function googleIsOn() {
  try {
    const r = await fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseKey }, cache: 'no-store' });
    if (!r.ok) return true; // can't tell, let Supabase decide
    const s = await r.json() as { external?: { google?: boolean } };
    return !!s.external?.google;
  } catch { return true; }
}

export async function supabaseGoogleUrl(next: string): Promise<string | null> {
  if (!(await googleIsOn())) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` } });
  return error ? null : data.url;
}
