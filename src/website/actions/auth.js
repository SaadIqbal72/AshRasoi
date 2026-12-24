'use server';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { BELL_COOKIE } from '@/website/lib/bell-memory';
import { setSampleGuest, clearSampleGuest, setSamplePhoto, getGuest } from '@/website/lib/auth/session';
import { revalidatePath } from 'next/cache';
import { emailError, nameError, phoneError, formatPhone } from '@/website/lib/validate';

const safeNext = (n) => (n.startsWith('/') && !n.startsWith('//') ? n : '/account');

export async function signInAction(_, f) {
  const email = String(f.get('email') ?? '').trim().toLowerCase(), password = String(f.get('password') ?? '');
  const errors = {};
  if (!email) errors.email = 'Add your email.'; else { const e = emailError(email); if (e) errors.email = e; }
  if (!password) errors.password = 'Add your password.';
  if (Object.keys(errors).length) return { errors, values: { email } };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseSignIn } = await import('@/website/lib/auth/actions-supabase');
    const r = await supabaseSignIn(email, password);
    if (r) return { message: r, values: { email } };
  } else {
    await setSampleGuest({ name: email.startsWith('amna') ? 'Amna Siddiqui' : email.split('@')[0], email, phone: '0300 555 0164' }, f.get('remember') === 'on');
  }
  redirect(safeNext(String(f.get('next') ?? '')));
}

export async function signUpAction(_, f) {
  const v = (k) => String(f.get(k) ?? '').trim();
  const errors = {};
  const n = nameError(v('name')); if (n) errors.name = n;
  const p = phoneError(v('phone')); if (p) errors.phone = p;
  if (!v('email')) errors.email = 'Add your email.'; else { const e = emailError(v('email')); if (e) errors.email = e; }
  if (String(f.get('password') ?? '').length < 8) errors.password = 'Use at least 8 characters.';
  const values = { name: v('name'), phone: v('phone'), email: v('email') };
  if (Object.keys(errors).length) return { errors, values };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseSignUp } = await import('@/website/lib/auth/actions-supabase');
    const r = await supabaseSignUp(v('email').toLowerCase(), String(f.get('password')), v('name'), formatPhone(v('phone')));
    if (r) return { message: r, values };
  } else {
    await setSampleGuest({ name: v('name'), email: v('email').toLowerCase(), phone: formatPhone(v('phone')) }, true);
  }
  redirect(safeNext(v('next')));
}

export async function signOutAction() {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseSignOut } = await import('@/website/lib/auth/actions-supabase');
    await supabaseSignOut();
  } else await clearSampleGuest();
  (await cookies()).delete(BELL_COOKIE); // the next person on this device starts a new chat with Bell
  redirect('/');
}

export async function resetPasswordAction(_, f) {
  const email = String(f.get('email') ?? '').trim().toLowerCase();
  const e = email ? emailError(email) : 'Add your email.';
  if (e) return { errors: { email: e }, values: { email } };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseResetPassword } = await import('@/website/lib/auth/actions-supabase');
    await supabaseResetPassword(email);
  }
  // Same answer either way, so nobody can test which emails have an account.
  return { message: 'If this email has an account, we sent a link to set a new password. Check your inbox.' };
}

export async function saveProfileAction(_, f) {
  const v = (k) => String(f.get(k) ?? '').trim();
  const errors = {};
  const n = nameError(v('name')); if (n) errors.name = n;
  const p = phoneError(v('phone')); if (p) errors.phone = p;
  const e = emailError(v('email')); if (e) errors.email = e;
  if (Object.keys(errors).length) return { errors };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseSaveProfile } = await import('@/website/lib/auth/actions-supabase');
    const r = await supabaseSaveProfile(v('name'), formatPhone(v('phone')));
    if (r) return { message: r };
  } else {
    await setSampleGuest({ name: v('name'), phone: formatPhone(v('phone')), email: v('email').toLowerCase() }, true);
  }
  return { message: 'Saved. Your new details show on your next order.' };
}

export async function googleAction(f) {
  const next = safeNext(String(f.get('next') ?? ''));
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') redirect('/sign-in?error=google');
  const { supabaseGoogleUrl } = await import('@/website/lib/auth/actions-supabase');
  const url = await supabaseGoogleUrl(next);
  redirect(url ?? '/sign-in?error=google');
}

export async function newPasswordAction(_, f) {
  const pw = String(f.get('password') ?? '');
  if (pw.length < 8) return { errors: { password: 'Use at least 8 characters.' } };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') return { message: 'Passwords can be changed once Supabase is connected.' };
  const { supabaseNewPassword } = await import('@/website/lib/auth/actions-supabase');
  const r = await supabaseNewPassword(pw);
  if (r) return { message: r };
  redirect('/account');
}

export async function addAddressAction(label, line) {
  if (line.trim().length < 3) return { message: 'Add the full address.' };
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') return { id: `a${Date.now()}` };
  try { const { insertAddress } = await import('@/website/lib/data/supabase'); return { id: await insertAddress(label.slice(0, 30), line.trim().slice(0, 200)) }; }
  catch { return { message: 'We could not save the address. Please try again.' }; }
}

/** Saves the profile photo. The browser has already cut it to a small square (photo: 256 px file, thumb: 96 px data URL). */
export async function savePhotoAction(f) {
  if (!(await getGuest())) return { message: 'Please sign in again.' };
  const photo = f.get('photo'), thumb = String(f.get('thumb') ?? '');
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    if (!photo || typeof photo === 'string' || !photo.size) return { message: 'Choose a photo first.' };
    if (photo.size > 1024 * 1024) return { message: 'That photo is too large. Try a smaller one.' };
    if (!['image/webp', 'image/jpeg', 'image/png'].includes(photo.type)) return { message: 'Use a JPG, PNG or WebP photo.' };
    const { supabaseSavePhoto } = await import('@/website/lib/auth/actions-supabase');
    const r = await supabaseSavePhoto(photo);
    if (r.url) revalidatePath('/account');
    return r;
  }
  if (!/^data:image\/(webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(thumb) || thumb.length > 3800) return { message: 'That photo could not be read. Try another one.' };
  await setSamplePhoto(thumb);
  revalidatePath('/account');
  return { url: thumb };
}

export async function removePhotoAction() {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase') {
    const { supabaseRemovePhoto } = await import('@/website/lib/auth/actions-supabase');
    const r = await supabaseRemovePhoto();
    if (r) return { message: r };
  } else await setSamplePhoto(null);
  revalidatePath('/account');
  return {};
}
