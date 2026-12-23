'use server';
import { revalidatePath } from 'next/cache';
import { db, staffContext } from './data';

const PATHS = ['/dashboard/live-tables', '/dashboard/live-tables/orders', '/dashboard/orders', '/dashboard/pos', '/dashboard/kitchen', '/dashboard/kitchen/dishes'];
const fresh = () => PATHS.forEach((p) => revalidatePath(p));
const run = async (f) => { try { const data = await f(); fresh(); return { ok: true, data }; } catch (e) { return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; } };
const STATUSES = ['accepted', 'cooking', 'ready', 'served', 'on_the_way', 'cancelled'];

/** Accept, start cooking, mark ready, mark served, reject. Optional new time in minutes. */
export async function setStatusAction(orderId, status, minutes) {
  const { who } = await staffContext();
  if (status && !STATUSES.includes(status)) return { ok: false, error: 'Unknown step' };
  const m = minutes ? Math.round(Number(minutes)) : null;
  return run(() => (db.isSupabase() ? db.rpc('dash_set_status', { p_order: orderId, p_status: status, p_minutes: m }) : db.sample.sampleSetStatus(orderId, status, m, who)));
}

export async function answerCallAction(sessionId) {
  await staffContext();
  return run(() => (db.isSupabase() ? db.rpc('dash_answer_call', { p_session: sessionId }) : db.sample.sampleAnswerCall(sessionId)));
}

export async function freeTableAction(sessionId) {
  await staffContext();
  return run(() => (db.isSupabase() ? db.rpc('dash_free_table', { p_session: sessionId }) : db.sample.sampleFreeTable(sessionId)));
}

/** Point of sale: send to kitchen. Prices are worked out on the server, never taken from the screen. */
export async function posOrderAction(input) {
  const { branch, who } = await staffContext();
  const service = ['dine_in', 'pickup', 'delivery'].includes(input?.service) ? input.service : 'dine_in';
  const items = (Array.isArray(input?.items) ? input.items : []).slice(0, 40).map((l) => ({ itemId: String(l.itemId), quantity: Math.round(Number(l.quantity)) || 1, optionIds: (l.optionIds ?? []).map(String).slice(0, 10), extra: String(l.extra ?? '').slice(0, 80) }));
  const a = { requestId: String(input?.requestId ?? ''), service, table: service === 'dine_in' ? Number(input?.table) || null : null, items, note: String(input?.note ?? '').slice(0, 300), guests: Number(input?.guests) || null, customer: String(input?.customer ?? '').slice(0, 60), phone: String(input?.phone ?? '').slice(0, 20), address: String(input?.address ?? '').slice(0, 200) };
  if (!/^[0-9a-f-]{36}$/i.test(a.requestId)) return { ok: false, error: 'Please try again.' };
  return run(() => (db.isSupabase()
    ? db.rpc('dash_pos_order', { p_branch: branch.branchId, p_request_id: a.requestId, p_service: a.service, p_table: a.table, p_items: a.items, p_note: a.note, p_guests: a.guests, p_customer: a.customer || null, p_phone: a.phone || null, p_address: a.address || null })
    : db.sample.samplePosOrder({ ...a, by: who })));
}

/** Cash, card or wallet, for a whole table visit or one takeaway order. */
export async function takePaymentAction({ sessionId, orderId, method, received, discount }) {
  await staffContext();
  if (!['cash', 'card', 'wallet'].includes(method)) return { ok: false, error: 'Pick how they pay' };
  const args = { sessionId: sessionId || null, orderId: sessionId ? null : orderId || null, method, received: received == null ? null : Number(received), discount: Number(discount) || 0 };
  if (!args.sessionId && !args.orderId) return { ok: false, error: 'Nothing to pay' };
  return run(() => (db.isSupabase()
    ? db.rpc('dash_take_payment', { p_session: args.sessionId, p_order: args.orderId, p_method: method, p_received: args.received, p_discount: args.discount })
    : db.sample.sampleTakePayment(args)));
}

export async function orderAction(orderId) {
  await staffContext();
  const { getOrder } = await import('./data');
  try { return { ok: true, data: await getOrder(orderId) }; } catch (e) { return { ok: false, error: e.message }; }
}

/* ---------- team: add, change or remove a person ---------- */
const TEAM_ROLES = ['owner', 'manager', 'cashier', 'waiter', 'chef', 'rider'];
const teamRun = async (f) => { try { const data = await f(); revalidatePath('/dashboard/team'); return { ok: true, data }; } catch (e) { return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; } };

/** Adds someone who already has an account, or changes their role, branch or station. The database checks who may do what. */
export async function addMemberAction(input) {
  const { branch } = await staffContext('/dashboard/team');
  const email = String(input?.email ?? '').trim().toLowerCase().slice(0, 120);
  const role = String(input?.role ?? '');
  const branchId = input?.branchId ? String(input.branchId).slice(0, 60) : null;
  const station = String(input?.station ?? '').trim().slice(0, 40);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: 'Write their email, like name@example.com' };
  if (!TEAM_ROLES.includes(role)) return { ok: false, error: 'Pick a role' };
  return teamRun(() => (db.isSupabase()
    ? db.rpc('dash_add_member', { p_restaurant: branch.restaurantId, p_email: email, p_role: role, p_branch: branchId, p_station: station || null })
    : db.sample.sampleAddMember({ email, role, branchId, station }, branch.role)));
}

/** Changes a person's name, phone, role, branch or station. The database checks who may do what. */
export async function editMemberAction(input) {
  const { branch } = await staffContext('/dashboard/team');
  const userId = String(input?.userId ?? '').slice(0, 60);
  const name = String(input?.name ?? '').trim().replace(/\s+/g, ' ').slice(0, 80);
  const phone = String(input?.phone ?? '').trim().slice(0, 20);
  const role = String(input?.role ?? '');
  const branchId = input?.branchId ? String(input.branchId).slice(0, 60) : null;
  const station = String(input?.station ?? '').trim().slice(0, 40);
  if (!userId) return { ok: false, error: 'Nobody picked' };
  if (name.length < 2) return { ok: false, error: 'Write their name' };
  if (phone && !/^[0-9+() -]{7,20}$/.test(phone)) return { ok: false, error: 'Write the phone number with digits only, like 0300 1234567' };
  if (!TEAM_ROLES.includes(role)) return { ok: false, error: 'Pick a role' };
  return teamRun(() => (db.isSupabase()
    ? db.rpc('dash_edit_member', { p_restaurant: branch.restaurantId, p_user: userId, p_name: name, p_phone: phone || null, p_role: role, p_branch: branchId, p_station: station || null })
    : db.sample.sampleEditMember({ userId, name, phone, role, branchId, station }, branch.role)));
}

export async function removeMemberAction(userId) {
  const { branch } = await staffContext('/dashboard/team');
  const id = String(userId ?? '').slice(0, 60);
  if (!id) return { ok: false, error: 'Nobody picked' };
  return teamRun(() => (db.isSupabase()
    ? db.rpc('dash_remove_member', { p_restaurant: branch.restaurantId, p_user: id })
    : db.sample.sampleRemoveMember(id, branch.role)));
}
