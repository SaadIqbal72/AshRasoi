/**
 * Small helpers for the attendance, shifts and payroll screens. Safe in the browser and on the server.
 * Days and months are Pakistan days and months ("2026-12-23", "2026-12-01").
 */
import { addDays, pkDate } from '@/dashboard/lib/when';

export const LEAVE = { annual: 'Annual leave', sick: 'Sick leave', unpaid: 'Unpaid leave', other: 'Other leave' };
export const LEAVE_STATUS = { requested: 'Waiting for a yes', approved: 'Approved', declined: 'Declined', cancelled: 'Cancelled' };
export const PAY = { monthly: 'a month', daily: 'a day', hourly: 'an hour' };
export const ITEM = { bonus: 'Bonus', deduction: 'Deduction', advance: 'Advance' };
export const METHOD = { cash: 'Cash', bank: 'Bank transfer', wallet: 'JazzCash or Easypaisa' };

/** Monday of the week a day is in. */
export function weekStart(date = pkDate()) {
  const dow = new Date(`${date}T12:00:00+05:00`).getUTCDay();
  return addDays(date, -((dow + 6) % 7));
}
export const weekDays = (monday) => Array.from({ length: 7 }, (_, i) => addDays(monday, i));

/** "2026-12-01" for the month a day is in, and months before or after it. */
export const monthOf = (date = pkDate()) => `${date.slice(0, 7)}-01`;
export function addMonths(month, n) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
}
export const isMonth = (s) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(s ?? ''));
export const monthName = (month) => new Date(`${month}T12:00:00+05:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' });
export const daysInMonth = (month) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

/** "7 h 30 min", "45 min". */
export function hm(min) {
  const m = Math.max(0, Math.round(Number(min) || 0));
  if (m < 60) return `${m} min`;
  return m % 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m / 60} h`;
}
/** Minutes between two moments, less a break. Open entries count up to now. */
export const worked = (e, now = Date.now()) => e.minutes ?? Math.max(0, Math.round(((e.out ? new Date(e.out).getTime() : now) - new Date(e.in).getTime()) / 60_000) - (e.break || 0));

export const onLeave = (leave, userId, date) => leave.find((l) => l.userId === userId && l.status === 'approved' && l.from <= date && l.to >= date);

/** Who's who for the clock board, tiles and the grid: initials in a round badge. */
export const initials = (name) => String(name ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

/** The clock-in answers in plain words. */
export function pinProblem(r) {
  if (r.reason === 'wrong') return r.triesLeft > 0 ? `Wrong PIN. ${r.triesLeft} ${r.triesLeft === 1 ? 'try' : 'tries'} left.` : 'Wrong PIN. Locked for 5 minutes.';
  if (r.reason === 'locked') return 'Too many wrong tries. Try again in 5 minutes.';
  if (r.reason === 'no_pin') return 'No PIN yet. They set one with Switch person, then clock in.';
  if (r.reason === 'unknown') return 'This person is not on the team at this branch.';
  return 'That did not work. Please try again.';
}
