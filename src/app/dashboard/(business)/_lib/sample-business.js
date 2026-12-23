/** Made-up numbers for Dashboard, Customers, Branches and Settings in sample mode. Read only. */

const H = 3600_000, D = 24 * H;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const ahead = (ms) => new Date(Date.now() + ms).toISOString();
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' });
const pkHour = () => Number(new Date().toLocaleString('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Karachi' }));

/* Sales by hour for a normal day: lunch around 2 PM, dinner peak around 9 PM. */
const SHAPE = [6, 3, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 9, 14, 10, 6, 5, 9, 16, 22, 25, 19, 11];

export function sampleHome() {
  const h = pkHour();
  const byHour = SHAPE.map((v, hour) => ({ hour, today: hour <= h ? Math.round(v * 1180 * (1 + ((hour * 7) % 5) / 20)) : 0, lastWeek: Math.round(v * 1050) }));
  const sales = byHour.reduce((s, x) => s + x.today, 0);
  return {
    today: today(), now: new Date().toISOString(),
    sales, salesYesterday: Math.round(sales * 0.91), orders: Math.max(1, Math.round(sales / 2350)), ordersYesterday: Math.max(1, Math.round(sales / 2500)),
    guests: Math.round(sales / 1450), lastWeekTotal: byHour.reduce((s, x) => s + x.lastWeek, 0),
    byService: { dine_in: Math.round(sales * 0.58), pickup: Math.round(sales * 0.17), delivery: Math.round(sales * 0.25) },
    byHour,
    top: [
      { name: 'Chicken Karahi', image: '/images/menu/karahi.jpg', qty: 14, sales: 25200 },
      { name: 'Chicken Biryani', image: '/images/menu/biryani.jpg', qty: 11, sales: 9350 },
      { name: 'Seekh Kebab', image: '/images/menu/kebab.jpg', qty: 9, sales: 8100 },
      { name: 'Garlic Naan', image: '/images/menu/naan.jpg', qty: 26, sales: 3900 },
      { name: 'Doodh Patti Chai', image: '/images/menu/chai.jpg', qty: 18, sales: 3600 },
    ],
    recent: [
      { id: 's1', no: 1248, status: 'new', service: 'delivery', table: null, total: 3420, at: ago(4 * 60_000), customer: 'Hira Aslam' },
      { id: 's2', no: 1247, status: 'cooking', service: 'dine_in', table: 7, total: 5860, at: ago(12 * 60_000), customer: null },
      { id: 's3', no: 1246, status: 'ready', service: 'pickup', table: null, total: 1890, at: ago(19 * 60_000), customer: 'Usman Tariq' },
      { id: 's4', no: 1245, status: 'served', service: 'dine_in', table: 3, total: 7240, at: ago(31 * 60_000), customer: null },
      { id: 's5', no: 1244, status: 'on_the_way', service: 'delivery', table: null, total: 2650, at: ago(38 * 60_000), customer: 'Ayesha Khan' },
      { id: 's6', no: 1243, status: 'served', service: 'dine_in', table: 12, total: 4310, at: ago(52 * 60_000), customer: null },
    ],
    kitchen: { new: 2, cooking: 5, ready: 1, late: 1 },
    tables: { total: 18, busy: 11 },
    bookings: {
      count: 9, guests: 38,
      next: [
        { id: 'b1', name: 'Bilal Ahmed', party: 4, at: ahead(35 * 60_000), table: 7, status: 'confirmed' },
        { id: 'b2', name: 'Sana Mirza', party: 6, at: ahead(70 * 60_000), table: 14, status: 'confirmed' },
        { id: 'b3', name: 'Faisal Qureshi', party: 2, at: ahead(95 * 60_000), table: null, status: 'pending' },
        { id: 'b4', name: 'Nida Hassan', party: 8, at: ahead(2.5 * H), table: 15, status: 'confirmed' },
      ],
    },
    waitlist: 3,
    staff: {
      on: 7,
      people: [
        { name: 'Kamran Ali', role: 'manager', since: ago(6 * H) }, { name: 'Rashid Mehmood', role: 'chef', since: ago(5.5 * H) },
        { name: 'Zain Abbas', role: 'chef', since: ago(5 * H) }, { name: 'Ahmed Raza', role: 'waiter', since: ago(4 * H) },
        { name: 'Imran Shah', role: 'waiter', since: ago(4 * H) }, { name: 'Mariam Iqbal', role: 'cashier', since: ago(3.5 * H) },
        { name: 'Danish Khan', role: 'rider', since: ago(2 * H) },
      ],
    },
    rota: 9,
    attention: { lowStock: 3, unpaid: 18500, chats: 1, messages: 2, enquiries: 2, pending: 1, deliveries: 1 },
    branches: [
      { id: 'sample-1', name: 'Gulberg', open: true, sales, orders: Math.round(sales / 2350) },
      { id: 'sample-2', name: 'DHA Phase 5', open: true, sales: Math.round(sales * 0.78), orders: Math.round(sales / 2700) },
      { id: 'sample-3', name: 'Johar Town', open: false, sales: 0, orders: 0 },
    ],
  };
}

const PEOPLE = [
  ['Ayesha Khan', '0300 1112233', 'ayesha@example.com', true, 14, 2, 61200, 120, 3, ['delivery', 'dine_in'], 'Gulberg'],
  ['Bilal Ahmed', '0321 4455667', null, false, 9, 3, 48750, 210, 0.2, ['dine_in'], 'Gulberg'],
  ['Hira Aslam', '0333 9988776', 'hira@example.com', true, 7, 0, 22140, 75, 0.01, ['delivery'], 'DHA Phase 5'],
  ['Usman Tariq', '0345 1234987', null, false, 5, 1, 15890, 60, 0.05, ['pickup', 'dine_in'], 'Gulberg'],
  ['Sana Mirza', '0301 7766554', 'sana@example.com', true, 3, 4, 19300, 40, 1, ['dine_in'], 'DHA Phase 5'],
  ['Faisal Qureshi', '0322 3344556', null, false, 2, 1, 6420, 22, 0.5, ['dine_in'], 'Gulberg'],
  ['Nida Hassan', '0312 6655443', null, false, 1, 1, 4100, 12, 2, ['delivery'], 'Gulberg'],
  ['Omar Farooq', '0300 5566778', 'omar@example.com', true, 6, 0, 17650, 190, 62, ['pickup'], 'DHA Phase 5'],
  ['Zara Sheikh', '0334 2211009', null, false, 4, 0, 9860, 160, 75, ['delivery'], 'Gulberg'],
  ['Hamza Malik', '0303 8899001', null, false, 1, 0, 2350, 6, 6, ['pickup'], 'Gulberg'],
  ['Mahnoor Butt', '0315 4433221', 'mahnoor@example.com', true, 2, 1, 7900, 18, 4, ['dine_in'], 'DHA Phase 5'],
  ['Saad Javed', '0346 7788990', null, false, 11, 0, 38900, 300, 9, ['delivery', 'pickup'], 'Gulberg'],
];
const LIST = PEOPLE.map(([name, phone, email, registered, orders, bookings, spent, firstDays, lastDays, services, branch]) => ({
  key: `p${phone.replace(/\D/g, '').slice(-10)}`, name, phone, email, registered, orders, bookings, spent,
  first: ago(firstDays * D), last: ago(lastDays * D), services, branch,
}));

export function sampleCustomers({ search, filter, sort, limit, offset }) {
  const q = String(search ?? '').toLowerCase(), digits = q.replace(/\D/g, '');
  const f = LIST.filter((c) => (!q || c.name.toLowerCase().includes(q) || (c.email ?? '').includes(q) || (digits.length >= 3 && c.phone.replace(/\D/g, '').includes(digits)))
    && (filter === 'all' || (filter === 'new' && Date.now() - new Date(c.first) < 30 * D) || (filter === 'regular' && c.orders + c.bookings >= 3)
      || (filter === 'lapsed' && Date.now() - new Date(c.last) > 45 * D) || (filter === 'registered' && c.registered)));
  const by = { spent: (a, b) => b.spent - a.spent, visits: (a, b) => b.orders + b.bookings - (a.orders + a.bookings), recent: (a, b) => new Date(b.last) - new Date(a.last) }[sort] ?? (() => 0);
  const buyers = LIST.filter((c) => c.orders > 0);
  return {
    total: LIST.length, new: LIST.filter((c) => Date.now() - new Date(c.first) < 30 * D).length, returning: LIST.filter((c) => c.orders >= 2).length,
    buyers: buyers.length, avgSpend: Math.round(buyers.reduce((s, c) => s + c.spent, 0) / buyers.length), matched: f.length,
    list: [...f].sort(by).slice(offset, offset + limit),
  };
}

export function sampleCustomer(key) {
  const c = LIST.find((x) => x.key === key);
  if (!c) return null;
  const dishes = [['Chicken Karahi', 'karahi'], ['Garlic Naan', 'naan'], ['Chicken Biryani', 'biryani'], ['Mint Lassi', 'lassi'], ['Seekh Kebab', 'kebab']];
  const history = Array.from({ length: Math.min(8, c.orders + c.bookings) }, (_, i) => {
    const booking = i % 4 === 2 && c.bookings > 0;
    const service = c.services[i % c.services.length];
    return booking
      ? { kind: 'booking', id: `h${i}`, at: new Date(new Date(c.last).getTime() - i * 9 * D - 3 * D).toISOString(), total: 0, service: null, branch: c.branch, no: 300 + i, status: 'completed', detail: `${4 + (i % 3)} guests, table ${3 + i}` }
      : { kind: 'order', id: `h${i}`, at: new Date(new Date(c.last).getTime() - i * 9 * D).toISOString(), total: Math.round(c.spent / Math.max(1, c.orders)), service, branch: c.branch, no: 1240 - i * 13, status: service === 'delivery' ? 'delivered' : 'served', detail: `${1 + (i % 2)}× ${dishes[i % 5][0]}, ${2 + (i % 3)}× Garlic Naan` };
  });
  return {
    key: c.key, name: c.name, phone: c.phone, email: c.email, registered: c.registered, orders: c.orders, spent: c.spent, first: c.first, last: c.last,
    rating: c.orders > 3 ? 4.6 : null, ratings: c.orders > 3 ? 5 : 0,
    favourites: dishes.slice(0, 4).map(([name, f], i) => ({ name, image: `/images/menu/${f}.jpg`, qty: Math.max(1, c.orders - i * 2) })),
    history,
    addresses: c.services.includes('delivery') ? [{ label: 'Home', line: 'House 21, Street 4, Gulberg III, Lahore' }] : [],
  };
}

export function sampleBranches(current) {
  return {
    canEdit: true, current: current ?? 'sample-1',
    branches: [
      { id: 'sample-1', name: 'Gulberg', slug: 'gulberg', address: '12 Main Boulevard, Gulberg III, Lahore', phone: '042 3577 1100', hours: 'Every day, 1:00 PM to 1:00 AM', open: true, image: '/images/places/gulberg.jpg', lat: 31.5161, lng: 74.3511, today: 86400, ordersToday: 37, month: 2410000, ordersMonth: 1012, tables: 18, floors: 2, staff: 14, onShift: 7, busy: 11 },
      { id: 'sample-2', name: 'DHA Phase 5', slug: 'dha-phase-5', address: '88 Commercial Area, DHA Phase 5, Lahore', phone: '042 3589 2200', hours: 'Every day, 12:30 PM to midnight', open: true, image: '/images/places/dha-phase-5.jpg', lat: 31.4637, lng: 74.4086, today: 67300, ordersToday: 25, month: 1870000, ordersMonth: 744, tables: 14, floors: 1, staff: 11, onShift: 6, busy: 6 },
      { id: 'sample-3', name: 'Johar Town', slug: 'johar-town', address: '5 Khayaban-e-Firdousi, Johar Town, Lahore', phone: null, hours: 'Opening soon', open: false, image: '/images/places/johar-town.jpg', lat: null, lng: null, today: 0, ordersToday: 0, month: 0, ordersMonth: 0, tables: 0, floors: 0, staff: 2, onShift: 0, busy: 0 },
    ],
  };
}

export function sampleSettings() {
  return {
    canEdit: true,
    restaurant: { name: 'Ash Rasoi', slug: 'ash-rasoi', kind: 'restaurant', currency: 'PKR', taxRate: 16, deliveryFee: 150, testMode: true, since: ago(400 * D) },
    codes: [
      { id: 'c1', code: 'ASH10', percent: 10, active: true, until: null, uses: 42, given: 18900 },
      { id: 'c2', code: 'EID25', percent: 25, active: false, until: ago(90 * D), uses: 118, given: 96400 },
      { id: 'c3', code: 'WELCOME15', percent: 15, active: true, until: ahead(30 * D), uses: 9, given: 4300 },
    ],
    counts: { branches: 3, staff: 27, dishes: 15 },
  };
}
