/**
 * Dates and times in Pakistan time, the same on the server (which may run in UTC) and in the browser.
 * Pakistan has no daylight saving, so the offset is always +05:00.
 */
const TZ = 'Asia/Karachi';

export const pkTime = (t) => (t ? new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ }) : '');
export const pkDay = (t) => (t ? new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ }) : '');
export const pkLongDay = (t) => (t ? new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ }) : '');

/** "2026-12-23" for a moment, in Pakistan. */
export const pkDate = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: TZ });
/** "20:30" for a moment, in Pakistan. */
export const pkClock = (t = Date.now()) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ });

/** A date and a time typed on a form, as an exact moment. */
export const fromPk = (date, time = '00:00') => new Date(`${date}T${time.length === 5 ? `${time}:00` : time}+05:00`).toISOString();

/** Add days to "2026-12-23". */
export function addDays(date, n) {
  const d = new Date(`${date}T12:00:00+05:00`);
  d.setUTCDate(d.getUTCDate() + n);
  return pkDate(d);
}

export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s ?? '')) && !Number.isNaN(new Date(`${s}T12:00:00+05:00`).getTime());

/** "in 20 min", "12 min ago", for how soon a guest is due. */
export function fromNow(t, now = Date.now()) {
  const m = Math.round((new Date(t).getTime() - now) / 60_000);
  if (Math.abs(m) < 1) return 'now';
  const a = Math.abs(m), s = a >= 90 ? `${Math.floor(a / 60)} h ${a % 60 ? `${a % 60} min` : ''}`.trim() : `${a} min`;
  return m > 0 ? `in ${s}` : `${s} ago`;
}

/** Start of the service day: 6 AM in Pakistan (the restaurant is open past midnight). */
export const serviceDayStart = (now = Date.now()) => fromPk(pkDate(now - 6 * 3600_000), '06:00');
