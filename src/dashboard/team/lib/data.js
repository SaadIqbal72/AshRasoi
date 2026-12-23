import 'server-only';
import { db } from '@/dashboard/waiter-and-cashier/lib/data';
import * as T from './sample-team';

const n = (v) => (v == null ? v : Number(v));
const NUMS = ['no', 'rate', 'hours', 'days', 'unpaidDays', 'base', 'leaveCut', 'bonus', 'deduction', 'advance', 'net'];
/** Money and hours come from the database as numbers or strings; make them numbers. */
const nums = (o) => (o ? { ...o, ...Object.fromEntries(NUMS.filter((k) => k in o).map((k) => [k, n(o[k])])) } : null);

/** Who is in now, today's shifts and leave, and (for owners and managers) the time sheet from one moment to another. */
export async function getAttendance(branchId, from, to) {
  return db.isSupabase() ? db.rpc('dash_attendance', { p_branch: branchId, p_from: from, p_to: to }) : T.sampleAttendance(branchId, from, to);
}

/** Planned shifts from one moment to another (at most 5 weeks), leave on those days, and leave waiting for a yes. */
export async function getRota(branchId, from, to) {
  return db.isSupabase() ? db.rpc('dash_rota', { p_branch: branchId, p_from: from, p_to: to }) : T.sampleRota(branchId, from, to);
}

/** Pay for a month ("2026-12-01") for everyone the signed-in person manages. Owners and managers only. */
export async function getPayroll(restaurantId, month) {
  const d = db.isSupabase() ? await db.rpc('dash_payroll', { p_restaurant: restaurantId, p_month: month }) : T.samplePayroll(month);
  return {
    ...d,
    people: (d.people ?? []).map((p) => ({
      ...p,
      pay: p.pay ? { ...p.pay, amount: n(p.pay.amount) } : null,
      calc: nums(p.calc),
      slip: nums(p.slip),
      items: (p.items ?? []).map((i) => ({ ...i, amount: n(i.amount) })),
    })),
  };
}

export const team = { sample: T };
