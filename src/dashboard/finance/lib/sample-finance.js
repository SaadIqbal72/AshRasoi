/**
 * Made-up numbers for sample mode, close to the Figma screens. Expenses and dish costs can be changed
 * (kept in memory until the server restarts); everything else is fixed.
 */
import { addDays, pkDate } from '@/dashboard/lib/when';
import { monthsBack, weekStart } from './dates';

const store = () => (globalThis.__financeSample ??= {});
const IMG = (f) => `/images/menu/${f}.jpg`;

/* ---------- expenses */
function seedExpenses() {
  const s = weekStart(pkDate());
  const rows = [
    ['Gas bill', 64200, 5, 'utilities', 'bank'], ['Chicken, 40 kg', 25600, 5, 'food', 'unpaid'], ['Rider fuel', 7400, 4, 'delivery', 'cash'],
    ['Fryer repair', 18500, 3, 'repairs', 'cash'], ['Menu printing', 12800, 2, 'marketing', 'bank'], ['Cleaning supplies', 6900, 2, 'other', 'cash'],
    ['Beef mince, 20 kg', 25000, 2, 'food', 'cash'],
    ['Vegetables', 14200, -3, 'food', 'cash'], ['Electricity bill', 51800, -5, 'utilities', 'bank'], ['Shop rent', 120000, -20, 'rent', 'bank'],
  ];
  return rows.map(([title, amount, d, category, paidFrom], i) => ({ id: `x${i + 1}`, title, amount, date: [addDays(s, d), pkDate()].sort()[0], category, paidFrom, receipt: null, repeats: false }));
}
const expenses = () => (store().expenses ??= seedExpenses());

export function sampleExpenses(day) {
  const from = weekStart(day ?? pkDate()), to = addDays(from, 6);
  const list = expenses().filter((e) => e.date >= from && e.date <= to).sort((a, b) => (a.date < b.date ? 1 : -1)).map((e) => ({ ...e, paid: e.paidFrom !== 'unpaid' }));
  const byCategory = {};
  list.forEach((e) => { byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount; });
  return {
    from, to, today: pkDate(), list, byCategory,
    total: list.reduce((s, e) => s + e.amount, 0), unpaid: list.filter((e) => !e.paid).reduce((s, e) => s + e.amount, 0),
    byDay: Array.from({ length: 7 }, (_, i) => { const d = addDays(from, i); return { day: d, amount: list.filter((e) => e.date === d).reduce((s, e) => s + e.amount, 0) }; }),
    sample: true,
  };
}
export function sampleSaveExpense(id, v) {
  const list = expenses();
  if (id) { const e = list.find((x) => x.id === id); if (!e) throw new Error('That expense was not found'); Object.assign(e, v); return e; }
  const e = { id: `x${Date.now()}`, receipt: null, ...v };
  list.push(e);
  return e;
}
export function sampleDeleteExpense(id) {
  const list = expenses(), i = list.findIndex((x) => x.id === id);
  if (i >= 0) list.splice(i, 1);
}

/* ---------- sales */
const DAY_SALES = [221400, 142000, 139000, 151000, 165000, 215000, 186090];
export function sampleSales(days) {
  const to = pkDate(), from = addDays(to, -(days - 1));
  const byDay = Array.from({ length: days }, (_, i) => {
    const sales = DAY_SALES[(i + 7 - (days % 7)) % 7] * (0.92 + ((i * 37) % 17) / 100);
    return { day: addDays(from, i), sales: Math.round(sales / 10) * 10, orders: Math.round(sales / 1900) };
  });
  const sales = byDay.reduce((s, d) => s + d.sales, 0), orders = byDay.reduce((s, d) => s + d.orders, 0);
  const best = byDay.reduce((a, b) => (b.sales > a.sales ? b : a), byDay[0]);
  return {
    from, to, days, byDay, sales, orders, prevSales: Math.round(sales * 0.94), prevOrders: Math.round(orders * 0.97),
    best: { day: best.day, sales: best.sales },
    methods: { cash: Math.round(orders * 0.41), card: Math.round(orders * 0.33), wallet: Math.round(orders * 0.26) },
    sellers: [
      { name: 'Chicken karahi', image: IMG('karahi'), sold: Math.round(142 * days / 7), sales: Math.round(205900 * days / 7) },
      { name: 'Zinger burger', image: IMG('burger'), sold: Math.round(98 * days / 7), sales: Math.round(67620 * days / 7) },
      { name: 'Chicken biryani', image: IMG('biryani'), sold: Math.round(131 * days / 7), sales: Math.round(62880 * days / 7) },
    ],
    hours: [{ hour: 20, orders: Math.round(132 * days / 7) }, { hour: 21, orders: Math.round(116 * days / 7) }, { hour: 13, orders: Math.round(81 * days / 7) }, { hour: 19, orders: Math.round(71 * days / 7) }],
    sample: true,
  };
}

/* ---------- analytics */
export function sampleAnalytics(weeks) {
  const to = pkDate(), from = addDays(to, -(7 * weeks - 1));
  const series = Array.from({ length: weeks }, (_, i) => {
    const t = i / Math.max(1, weeks - 1);
    const wave = Math.sin(i * 1.3) * 40000;
    return { start: addDays(from, 7 * i), sales: Math.round(980000 + t * 420000 + wave), before: Math.round(900000 + t * 300000 + wave * 0.6) };
  });
  const sales = series.reduce((s, w) => s + w.sales, 0), before = series.reduce((s, w) => s + w.before, 0);
  const heatBase = [
    [1, 1, 1, 2, 2, 2, 2], [1, 1, 1, 1, 1, 1, 1], [2, 2, 2, 2, 3, 3, 3], [3, 2, 3, 3, 4, 4, 4], [2, 2, 2, 3, 4, 4, 3], [1, 1, 1, 2, 3, 3, 2],
  ];
  const heat = heatBase.flatMap((row, slot) => row.map((v, d) => ({ dow: d + 1, slot, orders: v * 18 * weeks + ((d * 7 + slot * 3) % 11) * weeks })));
  return { from, to, weeks, series, sales, prevSales: before, guests: Math.round(785 * weeks), known: 1840, cameBack: 699, dineIn: 3100, qr: 1953, avgVisit: 58, heat, sample: true };
}

/* ---------- profit and loss */
const LINES = { food: 1590600, salaries: 1084000, rent: 420000, utilities: 268400, marketing: 96500, repairs: 58300, other: 41200 };
const SIX = [612, 688, 574, 801, 1034, 1261];
export function samplePnl(month) {
  const m = month, scale = (i) => 1 - i * 0.035;
  const lines = (k) => Object.fromEntries(Object.entries(LINES).map(([a, v]) => [a, Math.round(v * k)]));
  const now = { sales: 4820000, ...LINES };
  const before = { sales: 4655000, ...lines(1), food: 1520200, utilities: 311500 };
  return {
    month: m, now, before,
    six: SIX.map((p, i) => ({ month: monthsBack(m, 5 - i), sales: Math.round(4820000 * scale(5 - i)), profit: p * 1000 })),
    sample: true,
  };
}

/* ---------- employees */
export function sampleTeam(month) {
  const p = (id, name, role, hours, overtime, planned, late, absent, rating, tables) => ({ id, name, role, hours, overtime, planned, came: planned - absent, late, absent, rating, tables });
  return {
    month, sales: 4820000, salaries: 1060400,
    people: [
      p('s1', 'Hamza Ali', 'waiter', 152, 6, 22, 0, 1, 4.8, 212), p('s2', 'Adeel Noor', 'waiter', 147, 4, 21, 2, 0, 4.5, 139),
      p('s3', 'Komal Riaz', 'waiter', 138, 2, 21, 0, 1, 4.6, 121), p('s4', 'Sana Malik', 'waiter', 96, 0, 14, 1, 0, 4.7, 148),
      p('s5', 'Bilal Ahmed', 'chef', 214, 38, 24, 1, 0, 4.7, 0), p('s6', 'Usman Tariq', 'chef', 205, 31, 24, 0, 1, 4.6, 0),
      p('s7', 'Farhan Shah', 'chef', 198, 27, 23, 2, 0, 4.5, 0), p('s8', 'Ayesha Khan', 'cashier', 176, 9, 22, 0, 0, null, 0),
      p('s9', 'Imran Qureshi', 'rider', 182, 14, 23, 1, 1, null, 0), p('s10', 'Zain Abbas', 'rider', 168, 10, 22, 2, 1, null, 0),
    ],
    sample: true,
  };
}

/* ---------- products */
const COSTS = {};
const DISHES = [
  ['p1', 'Chicken karahi', 'karahi', 1450, 609, 584], ['p2', 'Chicken biryani', 'biryani', 480, 173, 541], ['p3', 'Zinger burger', 'burger', 690, 262, 402],
  ['p4', 'Seekh kebab', 'kebab', 780, 320, 377], ['p5', 'Karak chai', 'chai', 150, 78, 698], ['p6', 'Fajita pizza', 'pizza', 1650, 545, 188],
  ['p7', 'Peri peri wings', 'wings', 590, 260, 266], ['p8', 'Pepper steak', 'steak', 1890, 590, 92],
];
export function sampleProducts(days) {
  const k = days / 30;
  return {
    days, sample: true,
    dishes: DISHES.map(([id, name, img, price, cost, sold]) => ({ id, name, image: IMG(img), price, cost: id in COSTS ? COSTS[id] : cost, sold: Math.round(sold * k), sales: Math.round(sold * k) * price })),
  };
}
export function sampleSetCost(id, cost) { COSTS[id] = cost; }

/* ---------- inventory (sample only, until stock counts are kept) */
export function sampleInventory(month) {
  return {
    month, sample: true, used: 946200, sales: 3052000, wasted: 22700, missing: 6150, goal: 5000, stockDays: 4.2,
    weeks: [{ label: 'Week 48', used: 212000, bought: 236000 }, { label: 'Week 49', used: 228000, bought: 224000 }, { label: 'Week 50', used: 241000, bought: 262000 }, { label: 'Week 51', used: 265000, bought: 254000 }],
    why: { spoiled: 48, cooked: 27, left: 25 },
    gaps: [
      { item: 'Chicken, whole', should: 9, counted: 6.5, unit: 'kg', cost: 1600 }, { item: 'Mozzarella', should: 2.6, counted: 1.2, unit: 'kg', cost: 2660 },
      { item: 'Cooking oil', should: 5.5, counted: 4, unit: 'L', cost: 855 }, { item: 'Tomatoes', should: 19.2, counted: 18, unit: 'kg', cost: 252 },
    ],
  };
}
