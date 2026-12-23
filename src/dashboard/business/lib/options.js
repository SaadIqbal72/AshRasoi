/** Plain lists for Dashboard, Customers, Branches and Settings, shared by server pages and client parts (never put these in a 'use client' file). */

export const BOSS_ROLES = ['owner', 'manager'];

export const KINDS = [['restaurant', 'Restaurant'], ['cafe', 'Café'], ['fast_food', 'Fast food'], ['bakery', 'Bakery']];

export const CUSTOMER_FILTERS = [['all', 'Everyone'], ['new', 'New this month'], ['regular', 'Regulars'], ['lapsed', 'Not seen lately'], ['registered', 'Have an account']];
export const CUSTOMER_SORTS = [['recent', 'Last visit'], ['spent', 'Spent the most'], ['visits', 'Most visits']];

export const SERVICE_NAME = { dine_in: 'Dine in', pickup: 'Takeaway', delivery: 'Delivery' };
export const ROLE_NAME = { owner: 'Owner', manager: 'Manager', chef: 'Chef', waiter: 'Waiter', cashier: 'Cashier', host: 'Host', rider: 'Rider' };

export const ORDER_STATUS = {
  new: ['New', 'bg-[#fdecea] text-[#b82118]'], accepted: ['Cooking', 'bg-[#fff1d1] text-[#855300]'], cooking: ['Cooking', 'bg-[#fff1d1] text-[#855300]'],
  ready: ['Ready', 'bg-[#e3f4eb] text-[#1c7549]'], on_the_way: ['On the way', 'bg-[#e6eefc] text-[#1f4fa8]'], served: ['Served', 'bg-[#f0f0f2] text-[#5f5f66]'],
  delivered: ['Delivered', 'bg-[#f0f0f2] text-[#5f5f66]'], cancelled: ['Cancelled', 'bg-[#f0f0f2] text-[#8e8e95]'],
  pending: ['Waiting to confirm', 'bg-[#fff1d1] text-[#855300]'], confirmed: ['Confirmed', 'bg-[#e3f4eb] text-[#1c7549]'], seated: ['Seated', 'bg-[#e6eefc] text-[#1f4fa8]'],
  completed: ['Came', 'bg-[#f0f0f2] text-[#5f5f66]'], no_show: ['Did not come', 'bg-[#fdecea] text-[#b82118]'],
};
export const statusName = (s) => ORDER_STATUS[s] ?? [String(s ?? '').replace(/_/g, ' '), 'bg-[#f0f0f2] text-[#5f5f66]'];

export const initials = (n) => String(n ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || 'G';

/** "Up 12% on yesterday" style line for a KPI. */
export function versus(a, b, what) {
  if (!b) return a ? `Nothing ${what} by now` : `Nothing yet, nothing ${what} either`;
  const p = Math.round(((a - b) / b) * 100);
  return p === 0 ? `Same as ${what}` : `${p > 0 ? 'Up' : 'Down'} ${Math.abs(p)}% on ${what}`;
}
