import 'server-only';
/**
 * Sample mode for the host stand: tonight's bookings and a short waiting list at Ash Rasoi, Gulberg.
 * Lives in memory while the server runs. Same shapes as dash_host and dash_reservations.
 * Seating opens the table in the waiter and cashier sample, so the floor and the till see it.
 */
import { sampleOpenTable, sampleTableBusy, sampleTables } from '@/dashboard/waiter-and-cashier/lib/sample-store';
import { serviceDayStart } from '@/dashboard/lib/when';

const uid = () => (globalThis.crypto?.randomUUID?.() ?? String(Math.random()).slice(2));
const at = (m) => new Date(Date.now() + m * 60_000).toISOString();
const tableOf = (n) => sampleTables().find((t) => t.number === n);
const NEXT = { pending: ['confirmed', 'cancelled'], confirmed: ['seated', 'no_show', 'cancelled'], seated: ['completed'], no_show: ['confirmed'] };

function booking(o) {
  const t = tableOf(o.table) ?? {};
  return { id: uid(), email: null, hold: 15, occasion: null, notes: null, channel: 'website', createdAt: at(-600), endsAt: new Date(new Date(o.startsAt).getTime() + 120 * 60_000).toISOString(), ...o, area: t.area, seats: t.seats, floor: t.floor };
}

function seed() {
  const s = { no: 2040, reservations: [], waitlist: [], web: [] };
  const add = (no, table, mins, party, name, phone, status, extra) => s.reservations.push(booking({ no, table, startsAt: at(mins), party, name, phone, status, ...extra }));
  add(2030, 2, -80, 2, 'Nida Hussain', '0300 765 4321', 'no_show');
  add(2031, 6, -55, 4, 'Usman Tariq', '0300 111 2233', 'seated');
  add(2032, 11, -8, 6, 'Mehwish Ali', '0321 444 1188', 'confirmed', { occasion: 'Birthday', notes: 'Cake at 9. Please keep it in the fridge.' });
  add(2033, 4, 20, 2, 'Ahmed Raza', '0333 909 1212', 'confirmed', { channel: 'phone' });
  add(2034, 29, 45, 6, 'Khan family', '0345 222 7788', 'confirmed', { occasion: 'Anniversary' });
  add(2035, 16, 75, 4, 'Sara Javed', '0301 555 6611', 'pending', { channel: 'whatsapp' });
  add(2036, 41, 110, 2, 'Bilal Ahmed', '0302 818 3030', 'confirmed');
  s.waitlist.push({ id: uid(), name: 'Ayesha and family', phone: '0300 222 9090', party: 5, quoted: 25, note: 'High chair', status: 'called', source: 'walk_in', table: null, addedAt: at(-21), calledAt: at(-2), doneAt: null });
  s.waitlist.push({ id: uid(), name: 'Hassan', phone: '0300 123 4567', party: 3, quoted: 15, note: '', status: 'waiting', source: 'walk_in', table: null, addedAt: at(-12), calledAt: null, doneAt: null });
  s.waitlist.push({ id: uid(), name: 'Zainab', phone: null, party: 2, quoted: 10, note: '', status: 'seated', source: 'walk_in', table: 8, addedAt: at(-50), calledAt: at(-41), doneAt: at(-38) });
  s.web.push({ id: uid(), name: '', phone: '0322 777 1010', message: 'Waiting list for 9:30 PM', at: at(-40) });
  try { if (!sampleTableBusy(6)) sampleOpenTable(6); } catch { /* fine */ }
  return s;
}
const store = () => (globalThis.__dashHost ??= seed());
const out = (r) => ({ ...r, tableBusy: sampleTableBusy(r.table) });

export function sampleHost() {
  const s = store();
  const start = new Date(serviceDayStart()).getTime(), end = start + 86_400_000;
  const today = (t) => { const x = new Date(t).getTime(); return x >= start && x < end; };
  return {
    dayStart: new Date(start).toISOString(),
    reservations: s.reservations.filter((r) => today(r.startsAt)).sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map(out),
    waitlist: s.waitlist.filter((w) => ['waiting', 'called'].includes(w.status) || (w.doneAt && new Date(w.doneAt).getTime() >= start)).sort((a, b) => a.addedAt.localeCompare(b.addedAt)),
    web: s.web,
  };
}

export function sampleReservations(from, to, q = '') {
  const f = new Date(from).getTime(), t = new Date(to).getTime(), s = q.trim().toLowerCase(), d = s.replace(/\D/g, '');
  return store().reservations
    .filter((r) => { const x = new Date(r.startsAt).getTime(); return x >= f && x < t; })
    .filter((r) => !s || r.name.toLowerCase().includes(s) || String(r.no) === s.replace(/^#/, '') || (d.length >= 4 && r.phone.replace(/\D/g, '').includes(d)))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt)).map(out);
}

function overlaps(table, startsAt, endsAt, skipId) {
  const a = new Date(startsAt).getTime(), b = new Date(endsAt).getTime();
  return store().reservations.some((r) => r.id !== skipId && r.table === table && ['pending', 'confirmed', 'seated'].includes(r.status) && new Date(r.startsAt).getTime() < b && new Date(r.endsAt).getTime() > a);
}
function checkTable(n, party) {
  const t = tableOf(n);
  if (!t) throw new Error(`Table ${n} is not in this branch`);
  if (party > t.seats + 2) throw new Error(`Table ${n} has ${t.seats} seats`);
  return t;
}

export function sampleBook({ table, startsAt, party, name, phone, occasion, notes, channel, minutes = 120 }) {
  checkTable(table, party);
  if (new Date(startsAt).getTime() < Date.now() - 15 * 60_000) throw new Error('Pick a time between now and the next 90 days');
  const endsAt = new Date(new Date(startsAt).getTime() + minutes * 60_000).toISOString();
  if (overlaps(table, startsAt, endsAt)) throw new Error(`Table ${table} is already booked at that time`);
  const s = store();
  const r = booking({ no: ++s.no, table, startsAt, party, name, phone, occasion: occasion || null, notes: notes || null, channel, status: 'confirmed', createdAt: new Date().toISOString() });
  r.endsAt = endsAt;
  s.reservations.push(r);
  return out(r);
}

export function sampleBookingSet(id, status, { table, startsAt, party } = {}) {
  const r = store().reservations.find((x) => x.id === id);
  if (!r) throw new Error('Booking not found');
  if (table || startsAt || party) {
    if (!['pending', 'confirmed'].includes(r.status)) throw new Error('Only a booking that is still to come can be changed');
    const n = table ?? r.table, p = party ?? r.party;
    const t = checkTable(n, p);
    const len = new Date(r.endsAt).getTime() - new Date(r.startsAt).getTime();
    const st = startsAt ?? r.startsAt, en = new Date(new Date(st).getTime() + len).toISOString();
    if (overlaps(n, st, en, r.id)) throw new Error('That table is already booked at that time');
    Object.assign(r, { table: n, party: p, startsAt: st, endsAt: en, area: t.area, seats: t.seats, floor: t.floor });
  }
  if (status && status !== r.status) {
    if (!NEXT[r.status]?.includes(status)) throw new Error(`This booking cannot go from ${r.status} to ${status}`);
    if (status === 'seated') {
      if (sampleTableBusy(r.table)) throw new Error(`Table ${r.table} is still in use. Free it, or move the booking to another table.`);
      sampleOpenTable(r.table);
    }
    r.status = status;
  }
  return out(r);
}

export function sampleWaitAdd({ name, phone, party, quoted, note, source }) {
  const w = { id: uid(), name: name || 'Walk-in', phone: phone || null, party, quoted, note: note || '', status: 'waiting', source: source || 'walk_in', table: null, addedAt: new Date().toISOString(), calledAt: null, doneAt: null };
  store().waitlist.push(w);
  return w;
}

export function sampleWaitSet(id, status, table) {
  const w = store().waitlist.find((x) => x.id === id);
  if (!w) throw new Error('This guest is not on the list');
  if (['seated', 'left'].includes(w.status)) throw new Error('This guest is already off the list');
  const now = new Date().toISOString();
  if (status === 'called') Object.assign(w, { status, calledAt: now });
  else if (status === 'waiting') Object.assign(w, { status, calledAt: null });
  else if (status === 'left') Object.assign(w, { status, doneAt: now });
  else if (status === 'seated') {
    checkTable(table, w.party);
    if (sampleTableBusy(table)) throw new Error(`Table ${table} is in use`);
    sampleOpenTable(table);
    Object.assign(w, { status, table, doneAt: now });
  } else throw new Error('Unknown step');
  return w;
}

export function sampleMessageDone(id) {
  const s = store();
  s.web = s.web.filter((m) => m.id !== id);
}
