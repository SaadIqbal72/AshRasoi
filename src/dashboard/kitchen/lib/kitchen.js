/** Kitchen rules shared by the server and the browser: which lane a ticket is in, and the dish totals. */

/** Orders the kitchen still has to deal with. Served, sent out and cancelled ones are done. */
export const onLine = (o) => ['new', 'accepted', 'cooking', 'ready'].includes(o.status);

export const LANES = [
  { key: 'start', title: 'To start', hint: 'Accepted, not on the fire yet', dot: 'bg-[#f0a020]', has: (o) => o.status === 'new' || o.status === 'accepted' },
  { key: 'cooking', title: 'Cooking', hint: 'On the fire now', dot: 'bg-[#f0803c]', has: (o) => o.status === 'cooking' },
  { key: 'ready', title: 'Ready to go out', hint: 'Waiting for a waiter or rider', dot: 'bg-[#1c7549]', has: (o) => o.status === 'ready' },
  { key: 'served', title: 'Served', hint: 'Gone out today, newest first', dot: 'bg-[#8e8e95]', has: (o) => isOut(o) },
];

/** Left the pass: served at the table, picked up, with the rider or delivered. */
export const isOut = (o) => ['served', 'on_the_way', 'delivered'].includes(o.status);

/** When it left the kitchen, for the Served lane. */
export const outAt = (o) => ['served', 'on_the_way', 'delivered'].map((k) => o.events?.[k]?.at).filter(Boolean).sort().pop() ?? o.placedAt;

/** Table or order number typed in the search box. */
export function matches(o, q) {
  const s = String(q ?? '').trim().toLowerCase().replace(/^(table|t|order|#)\s*/, '');
  if (!s) return true;
  return String(o.no) === s || String(o.table ?? '') === s || (o.customer ?? '').toLowerCase().includes(s);
}

/** How many of each dish to cook, across every ticket not yet ready. Same dish with different options is listed per ticket. */
export function dishTotals(orders) {
  const map = new Map();
  for (const o of orders) {
    if (!['new', 'accepted', 'cooking'].includes(o.status)) continue;
    for (const i of o.items ?? []) {
      const d = map.get(i.name) ?? { name: i.name, image: i.image, qty: 0, cooking: 0, waiting: 0, tickets: [] };
      d.qty += i.quantity;
      if (o.status === 'cooking') d.cooking += i.quantity; else d.waiting += i.quantity;
      d.tickets.push({ orderId: o.id, no: o.no, table: o.table, service: o.service, status: o.status, qty: i.quantity, options: i.options, placedAt: o.placedAt });
      map.set(i.name, d);
    }
  }
  return [...map.values()].sort((a, b) => b.qty - a.qty || a.name.localeCompare(b.name));
}

/** "4:05" from milliseconds. */
export function clock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}
