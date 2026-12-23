import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { supabaseKey, supabaseUrl } from '@/global/lib/supabase/config';

/**
 * Supabase client for the dashboard. Uses the public key only; the database checks every staff action.
 * When "Keep me signed in" is off, the sign-in cookies end when the browser closes.
 */
export async function dashClient() {
  const store = await cookies();
  const forget = store.get('dash-keep')?.value === '0';
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => {
            const o = { ...options };
            if (forget && value) { delete o.maxAge; delete o.expires; }
            store.set(name, value, o);
          });
        } catch { /* a Server Component cannot set cookies: the proxy refreshes them instead */ }
      },
    },
  });
}

/** Turns Supabase errors into plain sentences for the screen. */
export function plainAuthError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return null;
  const code = error.code ?? '';
  const msg = String(error.message ?? '');
  if (code === 'invalid_credentials' || /invalid login/i.test(msg)) return 'wrong';
  if (code === 'email_not_confirmed') return 'Please confirm your email first. We sent you a code.';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || error.status === 429) return 'Too many tries in a short time. Please wait a few minutes.';
  if (code === 'user_already_exists' || /already registered/i.test(msg)) return 'This email already has an account. Sign in instead.';
  if (code === 'email_address_invalid') return 'This email is not accepted. Please use your own real email address.';
  if (code === 'weak_password') return 'Pick a stronger password, at least 8 letters and numbers.';
  if (code === 'otp_expired' || /expired|invalid.*token|token.*invalid/i.test(msg)) return 'That code is wrong or too old. Ask for a new one.';
  if (code === 'phone_provider_disabled' || /phone.*(disabled|not enabled)|unsupported phone/i.test(msg)) return 'Phone sign in is not switched on yet. Please use your email.';
  if (code === 'same_password') return 'Use a new password, not the old one.';
  if (code === 'signup_disabled') return 'New accounts are switched off right now.';
  console.error('[dashboard auth]', code, msg);
  return fallback;
}
