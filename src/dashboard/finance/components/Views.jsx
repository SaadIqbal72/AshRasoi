'use client';
/** Chart wrappers that need functions (formatting, lookups), which a server page cannot pass down. */
import { rs } from '@/dashboard/waiter-and-cashier/components/ui';
import { dayMonth } from '@/dashboard/finance/lib/dates';
import { HeatGrid, LineChart } from './charts';

/** Analytics: sales each week against the same week of the period before. */
export function WeeklySales({ series }) {
  const n = series.length, every = n > 14 ? 4 : 2;
  const labels = series.map((w, i) => (i === n - 1 ? 'Today' : dayMonth(w.start)));
  return (
    <LineChart label={`Weekly sales for ${n} weeks, against the period before`} height={330} format={rs}
      labels={labels} tipLabels={series.map((w) => `Week of ${dayMonth(w.start)}`)} tick={(i) => i === n - 1 || (i % every === 0 && i < n - 2)}
      series={[{ key: 'now', label: 'This period', color: '#d92b20', values: series.map((w) => w.sales), area: true }, { key: 'before', label: 'Period before', color: '#8e8e95', values: series.map((w) => w.before) }]} />
  );
}

export const SLOTS = ['Noon', '4 PM', '7 PM', '8 PM', '9 PM', '10 PM'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** Analytics: orders by day of the week and time of day. */
export function BusyTimes({ heat }) {
  const at = new Map(heat.map((h) => [`${h.slot}-${h.dow}`, Number(h.orders)]));
  return <HeatGrid label="Orders by day and time" cols={DAYS} rows={SLOTS} value={(r, c) => at.get(`${r}-${c + 1}`) ?? 0} format={(v) => `${v} ${v === 1 ? 'order' : 'orders'}`} />;
}

/** Inventory: what was used in cooking and what was bought, each week. */
export function UseAndBuy({ weeks }) {
  return (
    <LineChart label="Stock used and bought each week" height={240} format={rs} labels={weeks.map((w) => w.label)}
      series={[{ key: 'used', label: 'Used', color: '#d92b20', values: weeks.map((w) => w.used), area: true }, { key: 'bought', label: 'Bought', color: '#f0803c', values: weeks.map((w) => w.bought) }]} />
  );
}
