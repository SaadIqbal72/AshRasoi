'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { setSampleGuest, clearSampleGuest } from '@/lib/auth/session';
import { emailError, nameError, phoneError, formatPhone } from '@/lib/validate';

export type AuthState = { errors?: Record<string, string>; message?: string };
const safeNext = (n: string) => (n.startsWith('/') && !n.startsWith('//') ? n : '/account');

export async function signInAction(_: AuthState, f: FormData): Promise<AuthState> {
  const email = String(f.get('email') ?? '').trim().toLowerCase(), password = String(f.get('password') ?? '');
  const errors: Record<string, string> = {};
  if (!email) errors.email = 'Add your email.'; else { const e = emailError(email); if (e) errors.email = e; }
  if (!password) errors.password = 'Add your password.';
  if (Object.keys(errors).length) return { errors };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseSignIn } = await import('@/lib/auth/actions-supabase');
    const r = await supabaseSignIn(email, password);
    if (r) return { message: r };
  } else {
    await setSampleGuest({ name: email.startsWith('amna') ? 'Amna Siddiqui' : email.split('@')[0], email, phone: '0300 555 0164' }, f.get('remember') === 'on');
  }
  redirect(safeNext(String(f.get('next') ?? '')));
}

export async function signUpAction(_: AuthState, f: FormData): Promise<AuthState> {
  const v = (k: string) => String(f.get(k) ?? '').trim();
  const errors: Record<string, string> = {};
  const n = nameError(v('name')); if (n) errors.name = n;
  const p = phoneError(v('phone')); if (p) errors.phone = p;
  if (!v('email')) errors.email = 'Add your email.'; else { const e = emailError(v('email')); if (e) errors.email = e; }
  if (String(f.get('password') ?? '').length < 8) errors.password = 'Use at least 8 characters.';
  if (Object.keys(errors).length) return { errors };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseSignUp } = await import('@/lib/auth/actions-supabase');
    const r = await supabaseSignUp(v('email').toLowerCase(), String(f.get('password')), v('name'), formatPhone(v('phone')));
    if (r) return { message: r };
  } else {
    await setSampleGuest({ name: v('name'), email: v('email').toLowerCase(), phone: formatPhone(v('phone')), since: new Date().toISOString() }, true);
  }
  redirect(safeNext(v('next')));
}

export async function signOutAction() {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseSignOut } = await import('@/lib/auth/actions-supabase');
    await supabaseSignOut();
  } else await clearSampleGuest();
  redirect('/');
}

export async function resetPasswordAction(_: AuthState, f: FormData): Promise<AuthState> {
  const email = String(f.get('email') ?? '').trim().toLowerCase();
  const e = email ? emailError(email) : 'Add your email.';
  if (e) return { errors: { email: e } };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseResetPassword } = await import('@/lib/auth/actions-supabase');
    await supabaseResetPassword(email);
  }
  // Same answer either way, so nobody can test which emails have an account.
  return { message: 'If this email has an account, we sent a link to set a new password. Check your inbox.' };
}

export async function saveProfileAction(_: AuthState, f: FormData): Promise<AuthState> {
  const v = (k: string) => String(f.get(k) ?? '').trim();
  const errors: Record<string, string> = {};
  const n = nameError(v('name')); if (n) errors.name = n;
  const p = phoneError(v('phone')); if (p) errors.phone = p;
  const e = emailError(v('email')); if (e) errors.email = e;
  if (Object.keys(errors).length) return { errors };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseSaveProfile } = await import('@/lib/auth/actions-supabase');
    const r = await supabaseSaveProfile(v('name'), formatPhone(v('phone')));
    if (r) return { message: r };
  } else {
    const { getGuest } = await import('@/lib/auth/session');
    const old = await getGuest();
    await setSampleGuest({ ...old, name: v('name'), phone: formatPhone(v('phone')), email: v('email').toLowerCase() }, true);
  }
  // Show the new name everywhere (header, account page, booking forms) straight away.
  revalidatePath('/', 'layout');
  return { message: 'Saved. Your details are updated.' };
}

export async function googleAction(f: FormData) {
  const next = safeNext(String(f.get('next') ?? ''));
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') redirect('/sign-in?error=google');
  const { supabaseGoogleUrl } = await import('@/lib/auth/actions-supabase');
  const url = await supabaseGoogleUrl(next);
  redirect(url ?? '/sign-in?error=google');
}

export async function newPasswordAction(_: AuthState, f: FormData): Promise<AuthState> {
  const pw = String(f.get('password') ?? '');
  if (pw.length < 8) return { errors: { password: 'Use at least 8 characters.' } };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') return { message: 'Passwords can be changed once Supabase is connected.' };
  const { supabaseNewPassword } = await import('@/lib/auth/actions-supabase');
  const r = await supabaseNewPassword(pw);
  if (r) return { message: r };
  redirect('/account');
}

export async function addAddressAction(label: string, line: string): Promise<{ id?: string; message?: string }> {
  if (line.trim().length < 3) return { message: 'Add the full address.' };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') return { id: `a${Date.now()}` };
  try { const { insertAddress } = await import('@/lib/data/supabase'); return { id: await insertAddress(label.slice(0, 30), line.trim().slice(0, 200)) }; }
  catch { return { message: 'We could not save the address. Please try again.' }; }
}
