'use server';
import { revalidatePath } from 'next/cache';
import { db, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { addDays, fromPk, isDate } from '@/dashboard/lib/when';
import { team } from './data';
import { pinProblem } from './team';

const PATHS = ['/dashboard/attendance', '/dashboard/shifts', '/dashboard/payroll'];
const run = async (f) => {
  try { const data = await f(); PATHS.forEach((p) => revalidatePath(p)); return { ok: true, data }; }
  catch (e) { return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; }
};
const T = team.sample;
const sb = () => db.isSupabase();
const text = (v, n) => String(v ?? '').trim().slice(0, n);
const id = (v) => (v ? String(v) : null);
const TIME = /^\d{2}:\d{2}$/;
const MONTH = /^\d{4}-\d{2}-01$/;
/** A start and an end typed as times on one day: an end at or before the start is after midnight. */
const span = (date, a, b) => ({ start: fromPk(date, a), end: b ? fromPk(b <= a ? addDays(date, 1) : date, b) : null });

/* ---------- attendance */

/** Clock in or out with a 4-digit PIN, on the shared tablet. A second tap within 2 minutes does nothing. */
export async function clockAction(userId, pin) {
  const { branch } = await staffContext('/dashboard/attendance');
  if (!/^\d{4}$/.test(String(pin ?? ''))) return { ok: false, error: 'The PIN has 4 digits.' };
  const r = await run(() => (sb() ? db.rpc('dash_clock', { p_branch: branch.branchId, p_user: String(userId), p_pin: String(pin) }) : T.sampleClock(String(userId), String(pin))));
  if (r.ok && !r.data?.ok) return { ok: false, error: pinProblem(r.data ?? {}), reason: r.data?.reason };
  return r;
}

/** A manager adds or fixes a time: day, in, out (blank while they are still in), break and a note. */
export async function timeSaveAction(entryId, input) {
  const { branch } = await staffContext('/dashboard/attendance');
  const date = text(input?.date, 10), a = text(input?.in, 5), b = text(input?.out, 5);
  const breakMin = Math.round(Number(input?.break) || 0), note = text(input?.note, 200);
  if (!entryId && !input?.userId) return { ok: false, error: 'Pick a person' };
  if (!isDate(date) || !TIME.test(a) || (b && !TIME.test(b))) return { ok: false, error: 'Pick a day and the times' };
  if (!(breakMin >= 0 && breakMin <= 600)) return { ok: false, error: 'A break is 0 to 600 minutes' };
  const { start, end } = span(date, a, b);
  return run(() => (sb()
    ? db.rpc('dash_attendance_save', { p_id: id(entryId), p_branch: branch.branchId, p_user: id(input?.userId), p_in: start, p_out: end, p_break: breakMin, p_note: note })
    : T.sampleTimeSave(id(entryId), { userId: id(input?.userId), inAt: start, outAt: end, breakMin, note })));
}

export async function timeDeleteAction(entryId) {
  await staffContext('/dashboard/attendance');
  return run(() => (sb() ? db.rpc('dash_attendance_delete', { p_id: String(entryId) }) : T.sampleTimeDelete(String(entryId))));
}

/* ---------- shifts */

export async function shiftSaveAction(shiftId, input) {
  const { branch } = await staffContext('/dashboard/shifts');
  const date = text(input?.date, 10), a = text(input?.start, 5), b = text(input?.end, 5);
  if (!input?.userId) return { ok: false, error: 'Pick a person' };
  if (!isDate(date) || !TIME.test(a) || !TIME.test(b)) return { ok: false, error: 'Pick a day, a start and an end' };
  const { start, end } = span(date, a, b);
  const v = { userId: String(input.userId), startsAt: start, endsAt: end, station: text(input?.station, 40), note: text(input?.note, 200) };
  return run(() => (sb()
    ? db.rpc('dash_rota_save', { p_id: id(shiftId), p_branch: branch.branchId, p_user: v.userId, p_start: v.startsAt, p_end: v.endsAt, p_station: v.station, p_note: v.note })
    : T.sampleShiftSave(id(shiftId), v)));
}

export async function shiftDeleteAction(shiftId) {
  await staffContext('/dashboard/shifts');
  return run(() => (sb() ? db.rpc('dash_rota_delete', { p_id: String(shiftId) }) : T.sampleShiftDelete(String(shiftId))));
}

/** Copy last week's shifts into the week starting on this Monday. Clashes and leave are skipped. */
export async function copyWeekAction(monday) {
  const { branch } = await staffContext('/dashboard/shifts');
  if (!isDate(monday)) return { ok: false, error: 'Pick a week' };
  const week = fromPk(monday);
  return run(() => (sb() ? db.rpc('dash_rota_copy', { p_branch: branch.branchId, p_week: week }) : T.sampleCopyWeek(week)));
}

/* ---------- leave */

/** Leave for someone you manage is approved straight away. For yourself, it waits for your manager. */
export async function leaveSaveAction(input) {
  const { branch } = await staffContext('/dashboard/shifts');
  const v = { userId: String(input?.userId ?? ''), kind: text(input?.kind, 10), from: text(input?.from, 10), to: text(input?.to, 10) || text(input?.from, 10), note: text(input?.note, 300) };
  if (!v.userId) return { ok: false, error: 'Pick a person' };
  if (!['annual', 'sick', 'unpaid', 'other'].includes(v.kind)) return { ok: false, error: 'Pick the kind of leave' };
  if (!isDate(v.from) || !isDate(v.to) || v.to < v.from) return { ok: false, error: 'The last day is on or after the first day' };
  return run(() => (sb()
    ? db.rpc('dash_leave_save', { p_restaurant: branch.restaurantId, p_user: v.userId, p_kind: v.kind, p_from: v.from, p_to: v.to, p_note: v.note })
    : T.sampleLeaveSave(v)));
}

export async function leaveDecideAction(leaveId, status) {
  await staffContext('/dashboard/shifts');
  if (!['approved', 'declined', 'cancelled'].includes(status)) return { ok: false, error: 'Unknown step' };
  return run(() => (sb() ? db.rpc('dash_leave_decide', { p_id: String(leaveId), p_status: status }) : T.sampleLeaveDecide(String(leaveId), status)));
}

/* ---------- payroll */

export async function setPayAction(userId, kind, amount) {
  const { branch } = await staffContext('/dashboard/payroll');
  const a = Math.round(Number(amount) * 100) / 100;
  if (!['monthly', 'daily', 'hourly'].includes(kind)) return { ok: false, error: 'Pick monthly, daily or hourly' };
  if (!(a >= 0 && a <= 10_000_000)) return { ok: false, error: 'Check the amount' };
  return run(() => (sb() ? db.rpc('dash_set_pay', { p_restaurant: branch.restaurantId, p_user: String(userId), p_kind: kind, p_amount: a }) : T.sampleSetPay(String(userId), kind, a)));
}

/** A bonus, a deduction (breakage, late) or an advance already given, for one month. */
export async function payItemAction(userId, month, kind, amount, note) {
  const { branch } = await staffContext('/dashboard/payroll');
  const a = Math.round(Number(amount) * 100) / 100;
  if (!MONTH.test(String(month))) return { ok: false, error: 'Pick a month' };
  if (!['bonus', 'deduction', 'advance'].includes(kind)) return { ok: false, error: 'Pick bonus, deduction or advance' };
  if (!(a > 0 && a <= 10_000_000)) return { ok: false, error: 'Check the amount' };
  return run(() => (sb()
    ? db.rpc('dash_pay_item', { p_restaurant: branch.restaurantId, p_user: String(userId), p_month: month, p_kind: kind, p_amount: a, p_note: text(note, 120) })
    : T.samplePayItem(String(userId), month, kind, a, text(note, 120))));
}

export async function payItemDeleteAction(itemId) {
  await staffContext('/dashboard/payroll');
  return run(() => (sb() ? db.rpc('dash_pay_item_delete', { p_id: String(itemId) }) : T.samplePayItemDelete(String(itemId))));
}

/** Mark a month as paid. The figures are kept on a payslip, so later changes to times or pay do not change it. */
export async function payAction(userId, month, method) {
  const { branch } = await staffContext('/dashboard/payroll');
  if (!MONTH.test(String(month))) return { ok: false, error: 'Pick a month' };
  if (!['cash', 'bank', 'wallet'].includes(method)) return { ok: false, error: 'Pick how you paid' };
  return run(() => (sb() ? db.rpc('dash_pay', { p_restaurant: branch.restaurantId, p_user: String(userId), p_month: month, p_method: method }) : T.samplePay(String(userId), month, method)));
}

/** Owners only: undo a payment made by mistake. */
export async function unpayAction(slipId) {
  await staffContext('/dashboard/payroll');
  return run(() => (sb() ? db.rpc('dash_unpay', { p_slip: String(slipId) }) : T.sampleUnpay(String(slipId))));
}
