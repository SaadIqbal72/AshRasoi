import 'server-only';
/**
 * Sample mode for the waiter and cashier screens: a busy evening at Ash Rasoi, Gulberg.
 * Lives in memory while the server runs. Same shapes as the Supabase functions (dash_live, dash_orders …).
 */
import { categories as CATS, menuItems as ITEMS } from '@/global/lib/data/catalog';
import { floors as FLOORS, tables as TABLES } from '@/global/lib/data/static';

const LEVEL = Object.fromEntries(FLOORS.map((f) => [f.id, f.level]));
const FLOOR_NAME = Object.fromEntries(FLOORS.map((f) => [f.id, f.name]));
const min = (m) => new Date(Date.now() - m * 60_000).toISOString();
const uid = () => (globalThis.crypto?.randomUUID?.() ?? String(Math.random()).slice(2));

/** The catalogue as the till needs it: size is a required group, extras optional. */
export function sampleMenu() {
  return {
    categories: CATS.filter((c) => c.id !== 'loved').map((c) => ({ id: c.id, name: c.label })),
    items: ITEMS.map((m) => ({
      id: m.slug, categoryId: m.categoryIds.find((c) => c !== 'loved') ?? m.categoryIds[0], name: m.name, price: m.price, image: m.image ?? null,
      available: m.isAvailable !== false && !store().soldOut?.[m.slug], minutes: m.minutes, popular: m.categoryIds.includes('loved'), spicy: (m.tags ?? []).includes('spicy'),
      rating: m.rating ?? 4.7, ratings: m.ratingCount ?? 120,
      groups: [
        ...(m.sizes?.length ? [{ id: `${m.slug}-size`, name: 'Portion', required: true, options: m.sizes.map((s) => ({ id: s.id, name: s.label, price: s.price - m.sizes[0].price })) }] : []),
        ...(m.extras?.length ? [{ id: `${m.slug}-extra`, name: 'Extras', required: false, options: m.extras.map((s) => ({ id: s.id, name: s.label, price: s.price })) }] : []),
      ],
    })),
  };
}

function line(slug, quantity, options = '') {
  const m = ITEMS.find((x) => x.slug === slug) ?? ITEMS[0];
  return { id: uid(), menuItemId: m.slug, name: m.name, options, quantity, unitPrice: m.price, lineTotal: m.price * quantity, image: m.image ?? null };
}
function order(o) {
  const items = o.items;
  return { id: uid(), channel: 'qr_table', service: 'dine_in', note: '', minutes: 18, guests: null, customer: null, phone: null, address: null, payment: 'pay_at_table', paymentStatus: 'unpaid', rider: null, takenBy: null, paid: false, ...o, items, total: items.reduce((s, i) => s + i.lineTotal, 0) };
}
const ev = (list) => Object.fromEntries(list.map(([s, m, by]) => [s, { at: min(m), by: by ?? null }]));

function seed() {
  const s = { no: 1050, sessions: {}, orders: [], payments: [], calls: {} };
  const open = (n, m) => { const id = uid(); s.sessions[n] = { id, table: n, openedAt: min(m), status: 'open', paid: false }; return id; };
  const add = (o) => s.orders.push(order(o));
  add({ no: 1049, table: 12, sessionId: open(12, 6), status: 'new', placedAt: min(1), events: ev([['new', 1]]), items: [line('ash-chicken-burger', 2), line('masala-fries', 1), line('mint-margarita', 2)] });
  add({ no: 1048, table: 3, sessionId: open(3, 9), status: 'new', placedAt: min(3), events: ev([['new', 3]]), items: [line('sindhi-biryani', 3), line('garden-salad', 2)] });
  add({ no: 1047, table: 7, sessionId: open(7, 25), status: 'cooking', placedAt: min(7), minutes: 25, note: 'Extra lemon, please', guests: 4, events: ev([['new', 7], ['accepted', 6, 'Ayesha Khan'], ['cooking', 4, 'Chef Faisal']]), items: [line('charcoal-karahi', 1, 'Half, mild, extra lemon'), line('seekh-kebab', 1), line('roghni-naan', 4), line('sweet-lassi', 2)] });
  add({ no: 1044, table: 9, sessionId: open(9, 40), status: 'cooking', placedAt: min(31), minutes: 27, events: ev([['new', 31], ['accepted', 30, 'Hamza Ali'], ['cooking', 26, 'Chef Faisal']]), items: [line('tandoori-pizza', 1), line('fire-wings', 1)] });
  add({ no: 1046, table: 5, sessionId: open(5, 20), status: 'accepted', placedAt: min(12), minutes: 18, events: ev([['new', 12], ['accepted', 11, 'Sana Malik']]), items: [line('grilled-beef-steak', 1), line('masala-fries', 1)] });
  add({ no: 1045, table: 1, sessionId: open(1, 50), status: 'ready', placedAt: min(28), minutes: 22, events: ev([['new', 28], ['accepted', 27, 'Hamza Ali'], ['cooking', 25, 'Chef Faisal'], ['ready', 2, 'Chef Faisal']]), items: [line('chicken-wrap', 4), line('sweet-lassi', 2)] });
  add({ no: 1042, table: 14, sessionId: open(14, 70), status: 'served', placedAt: min(60), minutes: 20, events: ev([['new', 60], ['accepted', 59, 'Sana Malik'], ['cooking', 55], ['ready', 40], ['served', 38, 'Sana Malik']]), items: [line('charcoal-karahi', 1, 'Full'), line('roghni-naan', 6)] });
  add({ no: 1043, channel: 'website', service: 'delivery', table: null, sessionId: null, status: 'on_the_way', customer: 'Faizan Butt', phone: '0321 555 0101', address: 'House 14, Street 12, DHA Phase 5', payment: 'cod', rider: 'Bilal', placedAt: min(35), events: ev([['new', 35], ['accepted', 34], ['ready', 15], ['on_the_way', 12]]), items: [line('sindhi-biryani', 2), line('gulab-jamun', 1)] });
  add({ no: 1041, channel: 'walk_in', service: 'pickup', table: null, sessionId: null, status: 'served', customer: 'Hina Raza', payment: 'cod', paymentStatus: 'paid', paid: true, placedAt: min(52), events: ev([['accepted', 52, 'Ayesha Khan'], ['ready', 40], ['served', 38]]), items: [line('ash-chicken-burger', 1), line('masala-fries', 1)] });
  add({ no: 1039, channel: 'website', service: 'delivery', table: null, sessionId: null, status: 'cancelled', customer: 'Omar Sheikh', payment: 'cod', placedAt: min(75), events: ev([['new', 75], ['cancelled', 70, 'Ayesha Khan']]), items: [line('tandoori-pizza', 1), line('chicken-wrap', 2)] });
  s.calls[open(18, 15)] = true; // guests at 18 called the waiter, nothing ordered yet
  return s;
}
const store = () => (globalThis.__dashSample ??= seed());
const withPaid = (o) => ({ ...o, paid: o.paid || (o.sessionId ? !!Object.values(store().sessions).find((x) => x.id === o.sessionId)?.paid : false) });

export function sampleLive() {
  const s = store();
  const tables = TABLES.map((t) => {
    const v = s.sessions[t.number];
    return {
      id: `t${t.number}`, number: t.number, area: t.area, seats: t.seats, level: LEVEL[t.floorId] ?? 0, floor: FLOOR_NAME[t.floorId] ?? 'Ground floor',
      sessionId: v?.id ?? null, openedAt: v?.openedAt ?? null, billAsked: v?.status === 'bill_requested', waiterCalled: !!(v && s.calls[v.id]), paid: !!v?.paid,
      reservedFor: v ? null : t.reservedFor ?? null,
    };
  });
  const open = new Set(Object.values(s.sessions).map((v) => v.id));
  const orders = s.orders.filter((o) => !['served', 'cancelled', 'delivered'].includes(o.status) || (o.sessionId && open.has(o.sessionId))).sort((a, b) => b.placedAt.localeCompare(a.placedAt)).map(withPaid);
  const all = s.orders.filter((o) => o.status !== 'cancelled');
  const top = {};
  all.forEach((o) => o.items.forEach((i) => { top[i.name] = top[i.name] ?? { name: i.name, qty: 0, image: i.image }; top[i.name].qty += i.quantity; }));
  return {
    tables, orders,
    kpi: { sales: 186240 + all.reduce((x, o) => x + o.total, 0) - 22000, orders: 84 + all.length, byQr: 61, kitchenMinutes: 19 },
    top: Object.values(top).sort((a, b) => b.qty - a.qty).slice(0, 5),
  };
}

/** Kitchen "Served" lane: orders that left the pass, newest first. Same shape as dash_kitchen_served. */
const OUT = ['served', 'on_the_way', 'delivered'];
const outAt = (o) => OUT.map((k) => o.events?.[k]?.at).filter(Boolean).sort().pop() ?? o.placedAt;
export function sampleServed(limit = 30) {
  return store().orders.filter((o) => OUT.includes(o.status)).sort((a, b) => outAt(b).localeCompare(outAt(a))).slice(0, limit).map(withPaid);
}

const isOpen = (o) => !['served', 'delivered', 'cancelled'].includes(o.status);
export function sampleOrders(filter = 'all', search = '', limit = 10, offset = 0) {
  const s = store();
  const base = [...s.orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  const q = search.trim().toLowerCase();
  const f = base.filter((o) => (filter === 'all' || (filter === 'open' && isOpen(o)) || o.service === filter)
    && (!q || String(o.no) === q || String(o.table) === q.replace('table ', '') || (o.customer ?? '').toLowerCase().includes(q)));
  return {
    orders: f.slice(offset, offset + limit).map(withPaid), count: f.length,
    counts: { all: base.length, open: base.filter(isOpen).length, dine_in: base.filter((o) => o.service === 'dine_in').length, pickup: base.filter((o) => o.service === 'pickup').length, delivery: base.filter((o) => o.service === 'delivery').length },
    kpi: { open: base.filter(isOpen).length, waiting: base.filter((o) => o.status === 'new').length, sales: 186240, orders: 97, cancelled: base.filter((o) => o.status === 'cancelled').length, lastCancelled: base.find((o) => o.status === 'cancelled')?.no ?? null, avgMinutes: 19 },
  };
}

export function sampleOrder(id) {
  const o = store().orders.find((x) => x.id === id);
  if (!o) throw new Error('Order not found');
  return { ...withPaid(o), area: o.table ? TABLES.find((t) => t.number === o.table)?.area ?? null : null };
}

const NEXT = { new: ['accepted', 'cancelled'], accepted: ['cooking', 'ready', 'cancelled'], cooking: ['ready', 'cancelled'], ready: ['served', 'on_the_way'] };
export function sampleSetStatus(id, status, minutes, by) {
  const o = store().orders.find((x) => x.id === id);
  if (!o) throw new Error('Order not found');
  if (minutes) {
    const start = new Date(o.events.accepted?.at ?? o.placedAt).getTime();
    o.minutes = Math.max(1, Math.round((Date.now() - start) / 60_000) + minutes);
  }
  if (status && status !== o.status) {
    if (!NEXT[o.status]?.includes(status) || (status === 'served' && o.service === 'delivery')) throw new Error(`This order cannot go from ${o.status} to ${status}`);
    o.status = status;
    o.events = { ...o.events, [status]: { at: new Date().toISOString(), by } };
  }
  return withPaid(o);
}

export function samplePosOrder({ requestId, service, table, items, note, guests, customer, phone, address, by }) {
  const s = store();
  const done = s.orders.find((o) => o.requestId === requestId);
  if (done) return withPaid(done);
  const menu = sampleMenu();
  if (!Array.isArray(items) || !items.length) throw new Error('Add at least one dish');
  if (service === 'dine_in' && !TABLES.some((t) => t.number === table)) throw new Error('Pick a table for dine in');
  if (service === 'delivery' && String(address ?? '').trim().length < 5) throw new Error('Write the delivery address');
  const lines = items.map((l) => {
    const m = menu.items.find((x) => x.id === l.itemId);
    if (!m) throw new Error('A dish is not on the menu any more');
    if (!m.available) throw new Error(`${m.name} is sold out`);
    const opts = m.groups.flatMap((g) => g.options).filter((o) => (l.optionIds ?? []).includes(o.id));
    const unit = m.price + opts.reduce((x, o) => x + o.price, 0);
    const q = Math.max(1, Math.min(50, Number(l.quantity) || 1));
    return { id: uid(), menuItemId: m.id, name: m.name, options: [...opts.map((o) => o.name.split(',')[0]), l.extra].filter(Boolean).join(', '), quantity: q, unitPrice: unit, lineTotal: unit * q, image: m.image };
  });
  let sessionId = null;
  if (service === 'dine_in') {
    s.sessions[table] ??= { id: uid(), table, openedAt: new Date().toISOString(), status: 'open', paid: false };
    s.sessions[table].status = 'open';
    sessionId = s.sessions[table].id;
  }
  const now = new Date().toISOString();
  const o = order({ no: ++s.no, requestId, channel: 'walk_in', service, table: service === 'dine_in' ? table : null, sessionId, status: 'accepted', placedAt: now, note: String(note ?? '').slice(0, 300),
    guests: guests || null, customer: customer || null, phone: phone || null, address: address || null, payment: service === 'dine_in' ? 'pay_at_table' : 'cod', takenBy: by,
    minutes: Math.max(...lines.map((l) => menu.items.find((m) => m.id === l.menuItemId)?.minutes ?? 15)), events: { accepted: { at: now, by } }, items: lines });
  s.orders.push(o);
  return withPaid(o);
}

export function sampleTakePayment({ sessionId, orderId, method, received, discount = 0 }) {
  const s = store();
  let total, no;
  if (sessionId) {
    const v = Object.values(s.sessions).find((x) => x.id === sessionId);
    if (!v) throw new Error('This table is already closed');
    if (v.paid) throw new Error('This table is already paid');
    const list = s.orders.filter((o) => o.sessionId === sessionId && o.status !== 'cancelled');
    total = list.reduce((x, o) => x + o.total, 0); no = Math.max(...list.map((o) => o.no));
    if (total <= 0) throw new Error('Nothing to pay yet');
    total -= Math.max(0, discount);
    if (method === 'cash' && !(received >= total)) throw new Error('Cash received is less than the bill');
    v.paid = true;
    list.forEach((o) => { o.paymentStatus = 'paid'; o.paid = true; });
    // paying the bill frees the table, as in the database
    delete s.calls[sessionId];
    delete s.sessions[v.table];
  } else {
    const o = s.orders.find((x) => x.id === orderId);
    if (!o) throw new Error('Order not found');
    if (o.paymentStatus === 'paid') throw new Error('This order is already paid');
    total = o.total - Math.max(0, discount); no = o.no;
    if (method === 'cash' && !(received >= total)) throw new Error('Cash received is less than the bill');
    o.paymentStatus = 'paid'; o.paid = true;
  }
  const p = { paymentId: uid(), paid: total, received: method === 'cash' ? received : total, change: method === 'cash' ? received - total : 0, method, orderNo: no, at: new Date().toISOString(), freed: !!sessionId };
  s.payments.push(p);
  return p;
}

export function sampleFreeTable(sessionId) {
  const s = store();
  const v = Object.values(s.sessions).find((x) => x.id === sessionId);
  if (!v) return;
  const list = s.orders.filter((o) => o.sessionId === sessionId);
  if (!v.paid && list.some((o) => o.status !== 'cancelled')) throw new Error('Take the payment first');
  delete s.calls[sessionId];
  delete s.sessions[v.table];
}

/** Kitchen: sold out or back on. Kept in memory like everything else here. */
export function sampleSetAvailable(id, available) {
  if (!ITEMS.some((m) => m.slug === id)) throw new Error('Dish not found');
  const s = store();
  s.soldOut ??= {};
  if (available) delete s.soldOut[id]; else s.soldOut[id] = true;
  return { id, available };
}

/** Host stand: seat guests at a table (opens the visit, as a QR scan does). */
export const sampleTableBusy = (n) => !!store().sessions[n];
export function sampleOpenTable(n) {
  const s = store();
  if (!TABLES.some((t) => t.number === n)) throw new Error(`Table ${n} is not in this branch`);
  if (s.sessions[n]) throw new Error(`Table ${n} is still in use`);
  s.sessions[n] = { id: uid(), table: n, openedAt: new Date().toISOString(), status: 'open', paid: false };
}
export const sampleTables = () => TABLES.map((t) => ({ number: t.number, seats: t.seats, area: t.area, floor: FLOOR_NAME[t.floorId] ?? 'Ground floor' }));

export function sampleAnswerCall(sessionId) { delete store().calls[sessionId]; }
export function sampleReset() { globalThis.__dashSample = seed(); }

/* ---------- team (sample mode): same shape as dash_team ---------- */
function team() {
  const s = store();
  s.team ??= [
    { userId: 's-owner', name: 'Amna Siddiqui', email: 'amna@ashrasoi.pk', phone: '0300 555 0164', role: 'owner', branchId: null, branch: null, station: null, hasPin: false },
    ...[['s-ayesha', 'Ayesha Khan', 'cashier', 'Till 2', true], ['s-hamza', 'Hamza Ali', 'waiter', 'Tables 1 to 6', true], ['s-sana', 'Sana Malik', 'waiter', 'Tables 7 to 12', true], ['s-faisal', 'Faisal Butt', 'chef', 'Grill', false]]
      .map(([userId, name, role, station, hasPin]) => ({ userId, name, email: `${name.split(' ')[0].toLowerCase()}@ashrasoi.pk`, phone: null, role, branchId: 'gulberg', branch: 'Gulberg', station, hasPin })),
  ];
  return s.team;
}
const SAMPLE_BRANCHES = [{ id: 'gulberg', name: 'Gulberg' }, { id: 'dha-phase-5', name: 'DHA Phase 5' }, { id: 'johar-town', name: 'Johar Town' }];
export function sampleTeam(myRole) {
  return { myRole, myBranch: null, branches: SAMPLE_BRANCHES, members: team().map((m) => ({ ...m, isMe: false })), sample: true };
}
export function sampleAddMember({ email, role, branchId, station }, myRole) {
  if (myRole === 'manager' && ['owner', 'manager'].includes(role)) throw new Error('Only an owner can add owners and managers');
  const list = team();
  const branch = SAMPLE_BRANCHES.find((b) => b.id === branchId) ?? null;
  const old = list.find((m) => m.email === email);
  if (old) { if (myRole === 'manager' && ['owner', 'manager'].includes(old.role)) throw new Error('Only an owner can change an owner or a manager'); Object.assign(old, { role, branchId: role === 'owner' ? null : branch?.id ?? null, branch: role === 'owner' ? null : branch?.name ?? null, station: station || null }); return { ...old, isNew: false }; }
  const name = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const m = { userId: uid(), name, email, phone: null, role, branchId: branch?.id ?? null, branch: branch?.name ?? null, station: station || null, hasPin: false };
  list.push(m);
  return { ...m, isNew: true };
}
export function sampleEditMember({ userId, name, phone, role, branchId, station }, myRole) {
  const m = team().find((x) => x.userId === userId);
  if (!m) throw new Error('This person is not on the team any more');
  if (myRole === 'manager' && (['owner', 'manager'].includes(m.role) || ['owner', 'manager'].includes(role))) throw new Error('Only an owner can change owners and managers');
  const branch = role === 'owner' ? null : SAMPLE_BRANCHES.find((b) => b.id === branchId) ?? null;
  Object.assign(m, { name, phone: phone || null, role, branchId: branch?.id ?? null, branch: branch?.name ?? null, station: station || null });
  return { userId, name, role };
}
export function sampleRemoveMember(userId, myRole) {
  const list = team(), i = list.findIndex((m) => m.userId === userId);
  if (i < 0) return;
  if (myRole === 'manager' && ['owner', 'manager'].includes(list[i].role)) throw new Error('Only an owner can remove an owner or a manager');
  list.splice(i, 1);
}
