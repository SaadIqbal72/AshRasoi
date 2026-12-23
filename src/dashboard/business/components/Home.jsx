'use client';
/** Parts of the Dashboard that need the browser: the sales-by-hour chart (it formats numbers with functions). */
import { rs } from '@/dashboard/waiter-and-cashier/components/ui';
import { LineChart } from '@/dashboard/finance/components/charts';

const hourName = (h) => (h === 0 ? '12 AM' : h === 12 ? '12 PM' : h < 12 ? `${h} AM` : `${h - 12} PM`);

/**
 * Today so far against the same day last week, hour by hour. The day is shown from the first busy hour
 * to the last (at least noon to 11 PM), and today's line stops at the current hour.
 */
export function HourChart({ byHour, nowHour }) {
  const busy = byHour.filter((h) => h.today || h.lastWeek).map((h) => h.hour);
  const from = Math.min(12, ...busy), to = Math.max(23, nowHour, ...busy);
  const rows = byHour.filter((h) => h.hour >= from && h.hour <= to);
  const upTo = rows.findIndex((h) => h.hour === nowHour);
  return (
    <LineChart label="Sales by hour today, against the same day last week" height={260} format={rs}
      labels={rows.map((h) => hourName(h.hour))} tipLabels={rows.map((h) => `${hourName(h.hour)} to ${hourName((h.hour + 1) % 24)}`)}
      tick={(i) => i === 0 || i === rows.length - 1 || rows[i].hour % 3 === 0}
      series={[
        { key: 'week', label: 'Same day last week', color: '#8e8e95', values: rows.map((h) => h.lastWeek), dashed: true },
        { key: 'today', label: 'Today', color: '#d92b20', values: rows.map((h) => h.today), area: true, upTo: upTo < 0 ? rows.length - 1 : upTo },
      ]} />
  );
}
