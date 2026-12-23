'use server';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSupabase } from '@/dashboard/lib/mode';
import { cookieOptions, getPlaces, getStaffUser } from '@/dashboard/lib/session';
import { SAMPLE_PASSWORD, sampleCheckPin } from '@/dashboard/lib/sample';
import { formatPhone, isEmail, isPhone, passwordProblem, safeNext, toE164 } from '@/dashboard/lib/validate';

const MAX_TRIES = 5;
const text = (fd, k, max = 200) => String(fd.get(k) ?? '').trim().slice(0, max);

async function origin() {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  return `${h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')}://${host}`;
}
async function supa() {
  const { dashClient, plainAuthError } = await import('@/dashboard/lib/supabase');
  return { supabase: await dashClient(), plain: plainAuthError };
}

/** After sign in: no restaurant yet → set one up; more than one branch → choose; else straight in. */
async function landing(next) {
  const places = await getPlaces();
  if (!places.length) return '/dashboard/setup';
  const store = await cookies();
  const chosen = store.get('dash-branch')?.value;
  if (places.length > 1 && !places.some((p) => p.branchId === chosen)) return `/dashboard/branch${next ? `?next=${encodeURIComponent(next)}` : ''}`;
  if (places.length === 1) { store.set('dash-branch', places[0].branchId, cookieOptions(30)); store.set('dash-last-place', JSON.stringify(`${places[0].restaurant}, ${places[0].branch}`), cookieOptions(365)); }
  return safeNext(next);
}

// ---------- sign in
export async function signInAction(_prev, fd) {
  const login = text(fd, 'login', 120), password = String(fd.get('password') ?? ''), keep = fd.get('keep') === 'on', next = text(fd, 'next', 300);
  const values = { login, keep };
  const byPhone = !login.includes('@') && isPhone(login);
  if (!isEmail(login) && !byPhone) return { values, fields: { login: 'Write your email, or a phone like 0300 555 0164' } };
  if (!password) return { values, fields: { password: 'Write your password' } };

  const store = await cookies();
  let t = { n: 0, until: 0 };
  try { t = JSON.parse(store.get('dash-tries')?.value ?? 'null') ?? t; } catch { /* ignore */ }
  if (t.until > Date.now()) {
    const min = Math.ceil((t.until - Date.now()) / 60000);
    return { values, error: `Too many wrong tries. Wait ${min} ${min === 1 ? 'minute' : 'minutes'}, or make a new password.`, locked: true };
  }
  store.set('dash-keep', keep ? '1' : '0', cookieOptions(keep ? 365 : 0));

  let wrong = false;
  if (isSupabase()) {
    const { supabase, plain } = await supa();
    const { error } = await supabase.auth.signInWithPassword(byPhone ? { phone: toE164(login), password } : { email: login.toLowerCase(), password });
    const msg = plain(error);
    if (msg === 'wrong') wrong = true;
    else if (msg) return { values, error: msg };
  } else if (password !== SAMPLE_PASSWORD) wrong = true;
  else {
    const name = byPhone ? 'Bilal Ahmed' : login.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    store.set('dash-sample-user', JSON.stringify({ id: 'sample-' + login.toLowerCase(), email: byPhone ? '' : login.toLowerCase(), phone: byPhone ? formatPhone(login) : '', name, confirmed: true }), cookieOptions(keep ? 30 : 0));
  }

  if (wrong) {
    t.n += 1;
    if (t.n >= MAX_TRIES) { t = { n: 0, until: Date.now() + 5 * 60000 }; store.set('dash-tries', JSON.stringify(t), cookieOptions(1)); return { values, error: 'Too many wrong tries. Wait 5 minutes, or make a new password.', locked: true }; }
    store.set('dash-tries', JSON.stringify(t), cookieOptions(1));
    const left = MAX_TRIES - t.n;
    return { values, wrong: true, error: `That password is not right. You have ${left} ${left === 1 ? 'try' : 'tries'} left.`, fields: { password: 'Check the password and try again' } };
  }
  store.delete('dash-tries');
  redirect(await landing(next));
}

// ---------- create account (step 1 of 3)
export async function signUpAction(_prev, fd) {
  const { ROLE_IDS } = await import('@/dashboard/lib/roles');
  const role = String(fd.get('role') ?? '');
  const first = text(fd, 'first', 40), last = text(fd, 'last', 40), email = text(fd, 'email', 120).toLowerCase(), phone = formatPhone(fd.get('phone')), password = String(fd.get('password') ?? ''), agree = fd.get('agree') === 'on';
  const values = { first, last, email, phone, agree, role };
  const fields = {};
  if (!ROLE_IDS.includes(role)) fields.role = 'Pick your role';
  if (first.length < 2) fields.first = 'Write your first name';
  if (!last) fields.last = 'Write your last name';
  if (!isEmail(email)) fields.email = 'Write an email like you@restaurant.com';
  if (!isPhone(phone)) fields.phone = 'Write a mobile number like 0300 555 0164';
  const pw = passwordProblem(password);
  if (pw) fields.password = pw;
  if (!agree) fields.agree = 'Please agree to continue';
  if (Object.keys(fields).length) return { values, fields };
  const full = `${first} ${last}`;

  if (!isSupabase()) {
    (await cookies()).set('dash-sample-user', JSON.stringify({ id: 'sample-' + email, email, phone, name: full, confirmed: false, requestedRole: role }), cookieOptions(0));
    redirect(`/dashboard/verify?email=${encodeURIComponent(email)}`);
  }
  const { supabase, plain } = await supa();
  const { data, error } = await supabase.auth.signUp({
    email, password,
    // requested_role is only what they asked for. Access comes from the staff table, which only an owner can fill.
    options: { data: { full_name: full, phone, requested_role: role }, emailRedirectTo: `${await origin()}/auth/callback?next=/dashboard/setup` },
  });
  if (error) return { values, error: plain(error) };
  // Supabase hides "already registered" from strangers: an account with no identities means it exists
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return { values, error: 'This email already has an account. Sign in instead.' };
  redirect(data.session ? '/dashboard/setup' : `/dashboard/verify?email=${encodeURIComponent(email)}`);
}

// ---------- 6 digit code from the email
export async function verifyCodeAction(_prev, fd) {
  const email = text(fd, 'email', 120).toLowerCase(), code = String(fd.get('code') ?? '').replace(/\D/g, '');
  if (code.length !== 6) return { error: 'Write all 6 digits from the email' };
  if (!isSupabase()) {
    const store = await cookies();
    try { const u = JSON.parse(store.get('dash-sample-user')?.value ?? 'null'); if (u) store.set('dash-sample-user', JSON.stringify({ ...u, confirmed: true }), cookieOptions(0)); } catch { /* ignore */ }
    redirect('/dashboard/setup');
  }
  const { supabase, plain } = await supa();
  let { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' });
  if (error) ({ error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' }));
  if (error) return { error: plain(error, 'That code is wrong or too old. Ask for a new one.') };
  redirect('/dashboard/setup');
}

export async function resendCodeAction(email) {
  if (!isEmail(email)) return { error: 'We do not know which email to use. Start again.' };
  if (!isSupabase()) return { ok: true };
  const { supabase, plain } = await supa();
  const { error } = await supabase.auth.resend({ type: 'signup', email: email.toLowerCase(), options: { emailRedirectTo: `${await origin()}/auth/callback?next=/dashboard/setup` } });
  return error ? { error: plain(error) } : { ok: true };
}

// ---------- set up the restaurant (step 2 of 3)
const KINDS = ['restaurant', 'cafe', 'fast_food', 'bakery'];
export async function setupAction(_prev, fd) {
  const name = text(fd, 'name', 60), area = text(fd, 'area', 80), tables = Number(fd.get('tables')), kind = KINDS.includes(fd.get('kind')) ? fd.get('kind') : 'restaurant';
  const values = { name, area, tables: fd.get('tables'), kind };
  const fields = {};
  if (name.length < 2) fields.name = 'Write the restaurant name';
  if (area.length < 2) fields.area = 'Write the city and area, like Lahore, Gulberg';
  if (!Number.isInteger(tables) || tables < 1 || tables > 200) fields.tables = 'Between 1 and 200';
  if (Object.keys(fields).length) return { values, fields };
  const user = await getStaffUser();
  if (!user) redirect('/dashboard/sign-in?next=/dashboard/setup');
  if (user.requestedRole !== 'owner') return { values, error: 'Only owners set up a restaurant. Ask your restaurant owner to add you to the team.' };

  const store = await cookies();
  if (!isSupabase()) {
    const branch = area.includes(',') ? area.split(',').slice(1).join(',').trim() : area;
    const own = { restaurantId: 'own', restaurant: name, slug: 'own', branchId: 'own-1', branch, branchSlug: 'own-1', hours: 'Opens when you are ready', isOpen: true, role: 'owner', tables };
    store.set('dash-sample-own', JSON.stringify(own), cookieOptions(30));
    store.set('dash-branch', own.branchId, cookieOptions(30));
    redirect('/dashboard?welcome=1');
  }
  const { supabase } = await supa();
  const { data, error } = await supabase.rpc('dash_create_restaurant', { p_name: name, p_area: area, p_tables: tables, p_kind: kind, p_full_name: user.name, p_phone: user.phone || null });
  if (error) return { values, error: error.message?.length < 120 ? error.message : 'We could not save the restaurant. Please try again.' };
  store.set('dash-branch', data.branchId, cookieOptions(30));
  redirect('/dashboard?welcome=1');
}

// ---------- choose a branch
export async function chooseBranchAction(fd) {
  const id = text(fd, 'branch', 80), next = text(fd, 'next', 300);
  const places = await getPlaces();
  if (!places.some((p) => p.branchId === id)) redirect('/dashboard/branch');
  const store = await cookies();
  const p = places.find((x) => x.branchId === id);
  store.set('dash-branch', id, cookieOptions(30));
  store.set('dash-last-place', JSON.stringify(`${p.restaurant}, ${p.branch}`), cookieOptions(365));
  store.delete('dash-operator');
  redirect(safeNext(next));
}

// ---------- staff PIN on a shared till
export async function pinAction(userId, pin) {
  const store = await cookies();
  const branchId = store.get('dash-branch')?.value;
  if (!branchId) return { error: 'Choose the branch first.', reason: 'branch' };
  if (!/^\d{4}$/.test(String(pin))) return { error: 'The PIN has 4 digits.' };
  let r;
  if (isSupabase()) {
    const { supabase } = await supa();
    const { data, error } = await supabase.rpc('dash_check_pin', { p_branch: branchId, p_user: userId, p_pin: String(pin) });
    if (error) return { error: 'This till is not signed in to the branch. Ask a manager to sign in.' };
    r = data;
  } else r = sampleCheckPin(userId, String(pin));
  if (!r.ok) {
    if (r.reason === 'no_pin') return { error: 'You do not have a PIN yet. Ask your manager to set one.', reason: r.reason };
    if (r.reason === 'locked') return { error: 'Too many wrong tries. Wait 5 minutes or ask your manager.', reason: r.reason };
    if (r.reason === 'unknown') return { error: 'We do not know this person at this branch.', reason: r.reason };
    return { error: `Wrong PIN. ${r.triesLeft} ${r.triesLeft === 1 ? 'try' : 'tries'} left.`, reason: 'wrong', triesLeft: r.triesLeft };
  }
  store.set('dash-operator', JSON.stringify({ userId: r.userId, name: r.name, role: r.role, station: r.station ?? '', at: Date.now() }), { ...cookieOptions(0), maxAge: 12 * 3600 });
  return { ok: true };
}

export async function switchPersonAction() {
  (await cookies()).delete('dash-operator');
  redirect('/dashboard/pin');
}

// ---------- forgot password
export async function forgotAction(_prev, fd) {
  const login = text(fd, 'login', 120).toLowerCase();
  if (!isEmail(login)) return { values: { login }, fields: { login: isPhone(login) ? 'For now, write the email of your account' : 'Write your email' } };
  if (isSupabase()) {
    const { supabase, plain } = await supa();
    const { error } = await supabase.auth.resetPasswordForEmail(login, { redirectTo: `${await origin()}/auth/callback?next=/dashboard/new-password` });
    // say "sent" even if no account exists, so nobody can test which emails are signed up
    if (error && (error.status === 429 || /rate/i.test(error.code ?? ''))) return { values: { login }, error: plain(error) };
  }
  redirect(`/dashboard/forgot/sent?email=${encodeURIComponent(login)}`);
}

export async function resendResetAction(email) {
  if (!isEmail(email)) return { error: 'Start again from Forgot password.' };
  if (!isSupabase()) return { ok: true };
  const { supabase, plain } = await supa();
  const { error } = await supabase.auth.resetPasswordForEmail(email.toLowerCase(), { redirectTo: `${await origin()}/auth/callback?next=/dashboard/new-password` });
  return error && error.status === 429 ? { error: plain(error) } : { ok: true };
}

// ---------- new password (from the email link)
export async function newPasswordAction(_prev, fd) {
  const password = String(fd.get('password') ?? ''), again = String(fd.get('again') ?? '');
  const pw = passwordProblem(password);
  if (pw) return { fields: { password: pw } };
  if (password !== again) return { fields: { again: 'The two passwords are not the same' } };
  if (isSupabase()) {
    const { supabase, plain } = await supa();
    const { data } = await supabase.auth.getUser();
    if (!data?.user) return { error: 'This link is too old. Ask for a new one from Forgot password.', expired: true };
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return { error: plain(error) };
    await supabase.auth.signOut({ scope: 'others' });
  }
  redirect('/dashboard/password-changed');
}

// ---------- sign out
export async function signOutAction() {
  if (isSupabase()) { const { supabase } = await supa(); await supabase.auth.signOut({ scope: 'local' }); }
  const store = await cookies();
  ['dash-sample-user', 'dash-operator', 'dash-branch', 'dash-tries'].forEach((k) => store.delete(k));
  redirect('/dashboard/sign-in');
}
