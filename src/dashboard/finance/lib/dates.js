/** Dates for the finance screens, in Pakistan time. "2026-12-23" style strings in, words out. */
import { addDays, pkDate } from '@/dashboard/lib/when';

const at = (d) => new Date(`${d}T12:00:00+05:00`);
const fmt = (d, o) => at(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Karachi', ...o });

export const dayMonth = (d) => fmt(d, { day: 'numeric', month: 'short' });            // 18 Dec
export const dayLong = (d) => fmt(d, { day: 'numeric', month: 'long' });               // 19 December
export const weekday = (d) => fmt(d, { weekday: 'short' });                            // Sun
export const weekdayLong = (d) => fmt(d, { weekday: 'long' });                         // Sunday
export const monthName = (m) => fmt(m, { month: 'long' });                             // November
export const monthYear = (m) => fmt(m, { month: 'long', year: 'numeric' });            // November 2026
export const monthShort = (m) => at(m).toLocaleDateString('en-US', { timeZone: 'Asia/Karachi', month: 'short' }); // Sep, Nov

/** "13 to 19 December", or "28 November to 4 December" across months. */
export function span(a, b) {
  const same = a.slice(0, 7) === b.slice(0, 7);
  return same ? `${fmt(a, { day: 'numeric' })} to ${dayLong(b)}` : `${dayLong(a)} to ${dayLong(b)}`;
}

/** First day of this month, "2026-12-01". */
export const thisMonth = () => `${pkDate().slice(0, 7)}-01`;
/** The month n months before "2026-12-01". */
export function monthsBack(m, n) {
  const [y, mo] = m.split('-').map(Number);
  const t = new Date(Date.UTC(y, mo - 1 - n, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-01`;
}
/** "2026-11" from the address bar, checked; otherwise this month. */
export function monthParam(v) {
  const now = thisMonth();
  if (!/^\d{4}-\d{2}$/.test(String(v ?? ''))) return now;
  const m = `${v}-01`;
  return m > now || m < monthsBack(now, 24) ? now : m;
}
/** Sunday that starts the week holding a day. */
export function weekStart(d) {
  return addDays(d, -at(d).getUTCDay());
}
/** Short money for chart labels: 221k, 1.2M. */
export function short(n) {
  const v = Math.abs(Number(n) || 0), s = n < 0 ? '-' : '';
  if (v >= 1e6) return `${s}${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1).replace(/\.0$/, '')}M`;
  if (v >= 1e3) return `${s}${Math.round(v / 1e3)}k`;
  return `${s}${Math.round(v)}`;
}
export const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
