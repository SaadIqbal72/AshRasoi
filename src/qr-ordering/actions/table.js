'use server';
import * as T from '@/global/lib/table-data';

/** Every call returns words a guest can read, never a crash. */
async function wrap(f) {
  try { return { ok: true, data: await f() }; }
  catch (e) {
    if (e instanceof T.TableError) return { ok: false, code: e.code, error: e.message };
    console.error('[table]', e);
    return { ok: false, code: 'OFFLINE', error: 'We could not reach the restaurant. Check your internet and try again.' };
  }
}
const isKey = (k) => typeof k === 'string' && /^[0-9a-f-]{36}$/i.test(k);
const bad = () => ({ ok: false, code: 'VISIT_ENDED', error: 'This visit has ended. Scan the code on your table to start again.' });

export async function startVisitAction(token, kept) {
  if (typeof token !== 'string' || token.length > 80) return { ok: false, code: 'TABLE_NOT_FOUND', error: 'We do not know this code. Please ask a waiter for help.' };
  return wrap(async () => {
    // a finished visit stays on this phone, so the guest can still see the bill and rate the meal
    let key = isKey(kept) ? kept : null;
    let visit = key ? await T.getVisit(key).catch(() => null) : null;
    if (!key || !visit) { key = (await T.openTable(token)).guestKey; visit = await T.getVisit(key); }
    return { guestKey: key, menu: await T.getMenu(key), visit };
  });
}
export async function visitAction(key) { return isKey(key) ? wrap(() => T.getVisit(key)) : bad(); }
export async function placeTableOrderAction(key, requestId, lines, note) {
  return isKey(key) && isKey(requestId) ? wrap(async () => { await T.placeOrder(key, requestId, lines, String(note ?? '')); return T.getVisit(key); }) : bad();
}
export async function serviceAction(key, kind) {
  return isKey(key) ? wrap(async () => { await T.requestService(key, kind); return T.getVisit(key); }) : bad();
}
export async function rateAction(key, ratings, comment) {
  return isKey(key) ? wrap(async () => { await T.rateMeal(key, ratings, String(comment ?? '')); return T.getVisit(key); }) : bad();
}
