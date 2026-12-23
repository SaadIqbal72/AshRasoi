'use server';
import { revalidatePath } from 'next/cache';
import { db, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { isDate } from '@/dashboard/lib/when';
import { canSee, finance } from './data';
import { CATEGORIES, PAID_FROM } from './options';

const PATHS = ['/dashboard/expenses', '/dashboard/reports/profit-and-loss', '/dashboard/reports/products'];
const S = finance.sample;
const sb = () => db.isSupabase();
const BUCKET = 'expense-receipts';
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'application/pdf': 'pdf' };

async function boss() {
  const ctx = await staffContext('/dashboard/expenses');
  if (!canSee(ctx.branch.role)) throw new Error('Only owners and managers can do this');
  return ctx;
}
const run = async (f) => {
  try { const data = await f(); PATHS.forEach((p) => revalidatePath(p)); return { ok: true, data }; }
  catch (e) { return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; }
};
async function storage() {
  const { dashClient } = await import('@/dashboard/lib/supabase');
  return (await dashClient()).storage.from(BUCKET);
}

/** A one-time link the browser sends the receipt photo to, straight to storage (so big photos work on Vercel too). */
export async function receiptUploadAction(type, size) {
  return run(async () => {
    const { branch } = await boss();
    if (!sb()) throw new Error('Receipts are saved once the database is connected');
    const ext = TYPES[type];
    if (!ext) throw new Error('Use a JPG, PNG or PDF');
    if (!(size > 0 && size <= 10 * 1024 * 1024)) throw new Error('The file is bigger than 10 MB');
    const path = `${branch.restaurantId}/${crypto.randomUUID()}.${ext}`;
    const { data, error } = await (await storage()).createSignedUploadUrl(path);
    if (error) throw new Error('The receipt could not be uploaded. Please try again.');
    return { path, token: data.token };
  });
}

/** Add or change an expense. receipt: a path from receiptUploadAction, '' to remove it, or undefined to keep it. */
export async function saveExpenseAction(id, input) {
  return run(async () => {
    const { branch } = await boss();
    const title = String(input?.title ?? '').trim().slice(0, 80);
    const amount = Math.round(Number(String(input?.amount ?? '').replace(/[^\d.]/g, '')) * 100) / 100;
    const date = String(input?.date ?? ''), category = String(input?.category ?? ''), paidFrom = String(input?.paidFrom ?? '');
    if (title.length < 2) throw new Error('Say what it was for');
    if (!(amount > 0)) throw new Error('Type the amount in rupees');
    if (!isDate(date)) throw new Error('Pick the date');
    if (!CATEGORIES.some(([k]) => k === category)) throw new Error('Pick a category');
    if (!PAID_FROM.some(([k]) => k === paidFrom)) throw new Error('Pick where the money came from');
    const repeats = !!input?.repeats;
    const receipt = input?.receipt === undefined ? null : String(input.receipt);
    if (!sb()) return S.sampleSaveExpense(id, { title, amount, date, category, paidFrom, repeats });
    if (receipt && !receipt.startsWith(`${branch.restaurantId}/`)) throw new Error('That receipt is not for this restaurant');
    const old = id && receipt !== null ? await db.rpc('dash_expense_receipt', { p_id: id }) : null;
    const saved = await db.rpc('dash_expense_save', { p_branch: branch.branchId, p_id: id ?? null, p_title: title, p_amount: amount, p_date: date, p_category: category, p_paid_from: paidFrom, p_repeats: repeats, p_receipt: receipt });
    if (old && old !== receipt) await (await storage()).remove([old]);
    return saved;
  });
}

export async function deleteExpenseAction(id) {
  return run(async () => {
    await boss();
    if (!sb()) return S.sampleDeleteExpense(id);
    const path = await db.rpc('dash_expense_delete', { p_id: id });
    if (path) await (await storage()).remove([path]);
    return null;
  });
}

/** A link to the receipt that works for 5 minutes. */
export async function receiptLinkAction(id) {
  return run(async () => {
    await boss();
    if (!sb()) throw new Error('Sample mode has no receipts');
    const path = await db.rpc('dash_expense_receipt', { p_id: id });
    if (!path) throw new Error('No receipt was added');
    const { data, error } = await (await storage()).createSignedUrl(path, 300);
    if (error) throw new Error('The receipt could not be opened');
    return data.signedUrl;
  });
}

/** What one plate costs to make, for the margins on Products. Blank removes it. */
export async function setCostAction(itemId, value) {
  return run(async () => {
    await boss();
    const v = String(value ?? '').trim();
    const cost = v === '' ? null : Math.round(Number(v.replace(/[^\d.]/g, '')) * 100) / 100;
    if (cost !== null && !(cost >= 0 && cost <= 1000000)) throw new Error('Type the cost in rupees');
    if (!sb()) return S.sampleSetCost(itemId, cost);
    return db.rpc('dash_fin_set_cost', { p_item: itemId, p_cost: cost });
  });
}
