/** Plain lists for the finance screens, shared by server pages and client parts (never put these in a 'use client' file). */
export const CATEGORIES = [
  ['utilities', 'Utilities'], ['food', 'Food'], ['repairs', 'Repairs'], ['marketing', 'Marketing'],
  ['rent', 'Rent'], ['delivery', 'Delivery'], ['other', 'Other'],
];
export const categoryName = (k) => CATEGORIES.find(([id]) => id === k)?.[1] ?? 'Other';
export const PAID_FROM = [['cash', 'Cash drawer'], ['bank', 'Bank account'], ['wallet', 'JazzCash or Easypaisa'], ['owner', 'Owner paid'], ['unpaid', 'Not paid yet']];

export const WEEKS = [4, 8, 12, 26];
export const SALES_DAYS = [7, 14, 30, 90];
export const PRODUCT_DAYS = [7, 30, 90];

/** Colours for the donut charts. Checked for colour-blind readers: maroon and pink never sit next to a look-alike. */
export const PIE = ['#d92b20', '#f0803c', '#4a0a0f', '#f2a9a2', '#8e8e95'];

/** Who works in which team, for the employee report. */
export const TEAM_OF = { chef: 'Kitchen', waiter: 'Floor', cashier: 'Front desk', manager: 'Front desk', owner: 'Front desk', rider: 'Delivery' };
export const TEAMS = ['Kitchen', 'Floor', 'Front desk', 'Delivery'];
