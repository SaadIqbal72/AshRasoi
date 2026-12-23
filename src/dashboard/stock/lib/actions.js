'use server';
import { revalidatePath } from 'next/cache';
import { db, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { BOSS_ROLES, STOCK_ROLES } from './options';

/**
 * Changes from Menu, Recipes, Inventory and Purchasing. The database checks who may do what again;
 * these checks only give a clear message sooner. Sample mode does not save.
 */

const PATHS = ['/dashboard/menu', '/dashboard/recipes', '/dashboard/inventory', '/dashboard/purchasing', '/dashboard/suppliers', '/dashboard', '/dashboard/pos', '/dashboard/kitchen/dishes',
  '/dashboard/reports/products', '/dashboard/reports/inventory', '/dashboard/expenses'];
const PHOTO = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

async function who(roles, next) {
  const ctx = await staffContext(next);
  if (!roles.includes(ctx.branch.role)) throw new Error(roles.length === 2 ? 'Only owners and managers can do this' : 'Only owners, managers and chefs can do this');
  if (!db.isSupabase()) throw new Error('Sample mode: changes are saved once the database is connected');
  return ctx;
}
const run = async (f) => {
  try { const data = await f(); PATHS.forEach((p) => revalidatePath(p)); return { ok: true, data }; }
  catch (e) { return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; }
};
const id = (v) => { const s = String(v ?? ''); return /^[0-9a-f-]{36}$/i.test(s) ? s : null; };
const num = (v) => { const x = Number(String(v ?? '').replace(/[^\d.-]/g, '')); return Number.isFinite(x) ? x : null; };
const text = (v, max) => String(v ?? '').trim().slice(0, max);

/* ---------------------------------------------------------------- menu */

/** A one-time link the browser sends the dish photo to, straight to storage. */
export async function photoUploadAction(type, size) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/menu');
    const ext = PHOTO[type];
    if (!ext) throw new Error('Use a JPG, PNG or WebP photo');
    if (!(size > 0 && size <= 5 * 1024 * 1024)) throw new Error('The photo is bigger than 5 MB');
    const path = `${branch.restaurantId}/${crypto.randomUUID()}.${ext}`;
    const { dashClient } = await import('@/dashboard/lib/supabase');
    const bucket = (await dashClient()).storage.from('menu-images');
    const { data, error } = await bucket.createSignedUploadUrl(path);
    if (error) throw new Error('The photo could not be uploaded. Please try again.');
    return { path, token: data.token, url: bucket.getPublicUrl(path).data.publicUrl };
  });
}

export async function saveDishAction(dishId, v) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/menu');
    const groups = (Array.isArray(v?.groups) ? v.groups : []).slice(0, 8).map((g) => ({
      name: text(g.name, 40), required: !!g.required,
      options: (Array.isArray(g.options) ? g.options : []).slice(0, 20).map((o) => ({ name: text(o.name, 40), price: num(o.price) ?? 0 })).filter((o) => o.name),
    })).filter((g) => g.name || g.options.length);
    const image = v?.image ? String(v.image).slice(0, 400) : null;
    if (image && !image.startsWith('/') && !image.includes(`/menu-images/${branch.restaurantId}/`)) throw new Error('That photo is not for this restaurant');
    return db.rpc('dash_menu_item_save', {
      p_branch: branch.branchId, p_id: id(dishId),
      p: {
        name: text(v?.name, 60), categoryId: id(v?.categoryId), price: num(v?.price), short: text(v?.short, 120), description: text(v?.description, 600),
        minutes: Math.round(num(v?.minutes) ?? 15), available: v?.available !== false, popular: !!v?.popular, spicy: !!v?.spicy,
        vegetarian: !!v?.vegetarian, signature: !!v?.signature, image, groups,
      },
    });
  });
}

export async function deleteDishAction(dishId) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/menu');
    const r = await db.rpc('dash_menu_item_delete', { p_branch: branch.branchId, p_id: id(dishId) });
    const path = String(r?.image ?? '').split('/menu-images/')[1];
    if (path) { const { dashClient } = await import('@/dashboard/lib/supabase'); await (await dashClient()).storage.from('menu-images').remove([path]); }
    return r;
  });
}

export async function saveCategoryAction(catId, name) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/menu');
    return db.rpc('dash_menu_category_save', { p_branch: branch.branchId, p_id: id(catId), p_name: text(name, 40) });
  });
}

export async function deleteCategoryAction(catId) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/menu');
    return db.rpc('dash_menu_category_delete', { p_branch: branch.branchId, p_id: id(catId) });
  });
}

export async function reorderAction(kind, ids) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/menu');
    if (!['categories', 'items'].includes(kind)) throw new Error('Nothing to move');
    return db.rpc('dash_menu_reorder', { p_branch: branch.branchId, p_kind: kind, p_ids: (Array.isArray(ids) ? ids : []).map(id).filter(Boolean).slice(0, 500) });
  });
}

/** Sold out, or back on: the same switch the kitchen uses. */
export async function setDishOnAction(dishId, on) {
  return run(async () => {
    await who(STOCK_ROLES, '/dashboard/menu');
    return db.rpc('dash_set_available', { p_item: id(dishId), p_available: !!on });
  });
}

/* ---------------------------------------------------------------- recipes */

export async function saveRecipeAction(dishId, lines) {
  return run(async () => {
    const { branch } = await who(STOCK_ROLES, '/dashboard/recipes');
    const list = (Array.isArray(lines) ? lines : []).slice(0, 40).map((l) => ({ item: id(l.item), qty: num(l.qty) })).filter((l) => l.item);
    if (list.some((l) => !(l.qty > 0))) throw new Error('Type how much of each ingredient one plate uses');
    return db.rpc('dash_recipe_save', { p_branch: branch.branchId, p_item: id(dishId), p_lines: list });
  });
}

/* ---------------------------------------------------------------- inventory */

export async function saveStockItemAction(itemId, v) {
  return run(async () => {
    const { branch } = await who(STOCK_ROLES, '/dashboard/inventory');
    return db.rpc('dash_stock_item_save', {
      p_branch: branch.branchId, p_id: id(itemId),
      p: { name: text(v?.name, 60), unit: text(v?.unit, 6), category: text(v?.category, 12), cost: v?.cost === '' || v?.cost == null ? null : num(v.cost),
        par: num(v?.par) ?? 0, supplierId: id(v?.supplierId), start: v?.start === '' || v?.start == null ? null : num(v.start) },
    });
  });
}

export async function deleteStockItemAction(itemId) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/inventory');
    return db.rpc('dash_stock_item_delete', { p_branch: branch.branchId, p_id: id(itemId) });
  });
}

export async function countStockAction(counts) {
  return run(async () => {
    const { branch } = await who(STOCK_ROLES, '/dashboard/inventory');
    const list = (Array.isArray(counts) ? counts : []).slice(0, 500).map((c) => ({ item: id(c.item), qty: num(c.qty) })).filter((c) => c.item && c.qty != null);
    if (!list.length) throw new Error('Type at least one amount');
    if (list.some((c) => c.qty < 0)) throw new Error('Amounts cannot be below zero');
    return db.rpc('dash_stock_count', { p_branch: branch.branchId, p_counts: list });
  });
}

export async function wasteAction(itemId, amount, reason, note) {
  return run(async () => {
    const { branch } = await who(STOCK_ROLES, '/dashboard/inventory');
    return db.rpc('dash_stock_waste', { p_branch: branch.branchId, p_item: id(itemId), p_qty: num(amount), p_reason: text(reason, 10), p_note: text(note, 200) || null });
  });
}

/* ---------------------------------------------------------------- purchasing */

export async function savePoAction(poId, v, send) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/purchasing');
    const lines = (Array.isArray(v?.lines) ? v.lines : []).slice(0, 60).map((l) => ({ item: id(l.item), qty: num(l.qty), cost: num(l.cost) })).filter((l) => l.item);
    const expected = /^\d{4}-\d{2}-\d{2}$/.test(String(v?.expected ?? '')) ? v.expected : null;
    return db.rpc('dash_po_save', { p_branch: branch.branchId, p_id: id(poId), p_supplier: id(v?.supplierId), p_expected: expected, p_note: text(v?.note, 300) || null, p_lines: lines, p_send: !!send });
  });
}

export async function receivePoAction(poId, lines, paidFrom) {
  return run(async () => {
    await who(BOSS_ROLES, '/dashboard/purchasing');
    const list = (Array.isArray(lines) ? lines : []).map((l) => ({ id: id(l.id), qty: num(l.qty), cost: num(l.cost) })).filter((l) => l.id);
    const paid = ['cash', 'bank', 'wallet', 'owner', 'unpaid'].includes(paidFrom) ? paidFrom : null;
    return db.rpc('dash_po_receive', { p_id: id(poId), p_lines: list, p_paid_from: paid });
  });
}

export async function cancelPoAction(poId) {
  return run(async () => {
    await who(BOSS_ROLES, '/dashboard/purchasing');
    return db.rpc('dash_po_cancel', { p_id: id(poId) });
  });
}

export async function saveSupplierAction(supplierId, v) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/purchasing');
    return db.rpc('dash_supplier_save', { p_branch: branch.branchId, p_id: id(supplierId), p_name: text(v?.name, 80), p_contact: text(v?.contact, 80), p_phone: text(v?.phone, 30), p_note: text(v?.note, 300) });
  });
}

export async function deleteSupplierAction(supplierId) {
  return run(async () => {
    const { branch } = await who(BOSS_ROLES, '/dashboard/purchasing');
    return db.rpc('dash_supplier_delete', { p_branch: branch.branchId, p_id: id(supplierId) });
  });
}
