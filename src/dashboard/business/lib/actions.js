'use server';
import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { db, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { getCustomer } from './data';
import { BOSS_ROLES } from './options';

/**
 * Changes from Customers, Branches and Settings. The database checks who may do what again
 * (branches and settings are for the owner only); these checks only give a clear message sooner. Sample mode does not save.
 */

const PHOTO = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

async function who(next, { owner = false, write = true } = {}) {
  const ctx = await staffContext(next);
  if (!BOSS_ROLES.includes(ctx.branch.role)) throw new Error('Only owners and managers can do this');
  if (owner && ctx.branch.role !== 'owner') throw new Error('Only the owner can change this');
  if (write && !db.isSupabase()) throw new Error('Sample mode: changes are saved once the database is connected');
  return ctx;
}
const run = async (f) => {
  try { const data = await f(); revalidatePath('/dashboard', 'layout'); return { ok: true, data }; }
  catch (e) { unstable_rethrow(e); return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; }
};
const id = (v) => { const s = String(v ?? ''); return /^[0-9a-f-]{36}$/i.test(s) ? s : null; };
const num = (v) => { const x = Number(String(v ?? '').replace(/[^\d.-]/g, '')); return String(v ?? '').trim() && Number.isFinite(x) ? x : null; };
const text = (v, max) => String(v ?? '').trim().slice(0, max);

/* ---------------------------------------------------------------- customers */

/** One guest's visits, for the side panel. Reading only, so it works in sample mode too. */
export async function customerAction(key) {
  try {
    const { branch } = await who('/dashboard/customers', { write: false });
    if (!/^[pu][0-9a-f-]{3,40}$/i.test(String(key ?? ''))) throw new Error('That guest was not found');
    const c = await getCustomer(branch.branchId, String(key));
    if (!c) throw new Error('That guest was not found');
    return { ok: true, data: c };
  } catch (e) { unstable_rethrow(e); return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; }
}

/* ---------------------------------------------------------------- branches */

/** A one-time link the browser sends the branch photo to, straight to storage. */
export async function branchPhotoAction(type, size) {
  return run(async () => {
    const { branch } = await who('/dashboard/branches', { owner: true });
    const ext = PHOTO[type];
    if (!ext) throw new Error('Use a JPG, PNG or WebP photo');
    if (!(size > 0 && size <= 5 * 1024 * 1024)) throw new Error('The photo is bigger than 5 MB');
    const path = `${branch.restaurantId}/branches/${crypto.randomUUID()}.${ext}`;
    const { dashClient } = await import('@/dashboard/lib/supabase');
    const bucket = (await dashClient()).storage.from('menu-images');
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) throw new Error('The photo could not be uploaded. Please try again.');
    return { path, token: data.token, url: bucket.getPublicUrl(path).data.publicUrl };
  });
}

export async function saveBranchAction(branchId, v) {
  return run(async () => {
    const { branch } = await who('/dashboard/branches', { owner: true });
    const image = v?.image ? String(v.image).slice(0, 400) : null;
    if (image && !image.startsWith('/') && !image.includes(`/menu-images/${branch.restaurantId}/`)) throw new Error('That photo is not for this restaurant');
    return db.rpc('dash_branch_save', {
      p_branch: branch.branchId, p_id: id(branchId),
      p: { name: text(v?.name, 60), address: text(v?.address, 160), phone: text(v?.phone, 30), hours: text(v?.hours, 80), open: v?.open !== false, image, lat: num(v?.lat), lng: num(v?.lng) },
    });
  });
}

/* ---------------------------------------------------------------- settings */

export async function saveSettingsAction(v) {
  return run(async () => {
    const { branch } = await who('/dashboard/settings', { owner: true });
    return db.rpc('dash_settings_save', {
      p_branch: branch.branchId,
      p: { name: text(v?.name, 60), kind: text(v?.kind, 20), taxRate: num(v?.taxRate), deliveryFee: num(v?.deliveryFee), testMode: !!v?.testMode },
    });
  });
}

export async function saveCodeAction(codeId, v) {
  return run(async () => {
    const { branch } = await who('/dashboard/settings');
    const until = /^\d{4}-\d{2}-\d{2}$/.test(String(v?.until ?? '')) ? new Date(`${v.until}T23:59:59+05:00`).toISOString() : null;
    return db.rpc('dash_discount_save', { p_branch: branch.branchId, p_id: id(codeId), p_code: text(v?.code, 24), p_percent: num(v?.percent), p_until: until, p_active: v?.active !== false });
  });
}

export async function deleteCodeAction(codeId) {
  return run(async () => {
    const { branch } = await who('/dashboard/settings');
    return db.rpc('dash_discount_delete', { p_branch: branch.branchId, p_id: id(codeId) });
  });
}
