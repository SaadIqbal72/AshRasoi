import 'server-only';
/**
 * Sample mode for attendance, shifts and payroll at Ash Rasoi, Gulberg. Lives in memory while the server runs.
 * Same shapes and the same rules as the database functions in 20261223210000_team_time_and_pay.sql.
 * The person signed in to the sample is a manager: they manage cashiers, waiters, chefs and riders, not the owner.
 */
import { sampleCheckPin } from '@/dashboard/lib/sample';
import { addDays, fromPk, pkDate, serviceDayStart } from '@/dashboard/lib/when';
import { db } from '@/dashboard/waiter-and-cashier/lib/data';
import { addMonths, daysInMonth, monthOf, weekStart } from './team';

const uid = () => (globalThis.crypto?.randomUUID?.() ?? String(Math.random()).slice(2));
const ago = (min) => new Date(Date.now() - min * 60_000).toISOString();
const ms = (t) => new Date(t).getTime();
const overlap = (a1, a2, b1, b2) => ms(a1) < ms(b2) && ms(b1) < ms(a2);
const H = 3600_000;

const members = () => db.sample.sampleTeam('manager').members;
const person = (userId) => members().find((m) => m.userId === userId);
const nameOf = (userId) => person(userId)?.name ?? 'Former team member';
const canManage = (userId) => { const p = person(userId); return !!p && !['owner', 'manager'].includes(p.role); };
const must = (userId, what) => { if (!canManage(userId)) throw new Error(`Only an owner or this person’s manager can ${what}`); };

function seed() {
  const s = { att: [], rota: [], leave: [], pay: {}, items: [], slips: [], slipNo: 1001 };
  const today = pkDate(serviceDayStart());
  const plan = { 's-ayesha': ['12:00', '20:00', 'Till 2'], 's-hamza': ['16:00', '00:00', 'Tables 1 to 6'], 's-sana': ['16:00', '00:00', 'Tables 7 to 12'], 's-faisal': ['14:00', '23:00', 'Grill'] };
  const monday = weekStart(today);
  s.leave.push({ id: uid(), userId: 's-sana', kind: 'annual', from: addDays(today, 5), to: addDays(today, 6), note: 'Wedding in the family', status: 'approved', createdAt: ago(3000), decidedBy: 'Amna Siddiqui' });
  s.leave.push({ id: uid(), userId: 's-hamza', kind: 'unpaid', from: addDays(today, 9), to: addDays(today, 9), note: 'Exam', status: 'requested', createdAt: ago(200), decidedBy: null });
  s.leave.push({ id: uid(), userId: 's-faisal', kind: 'sick', from: addDays(today, -4), to: addDays(today, -4), note: 'Fever', status: 'approved', createdAt: ago(7000), decidedBy: 'Amna Siddiqui' });
  const away = (userId, day) => s.leave.some((l) => l.userId === userId && l.status === 'approved' && l.from <= day && l.to >= day);
  // three weeks of shifts (the one before last, last week, this week). Monday is the day off for waiters and the cashier. None on leave days.
  for (let d = -14; d < 7; d += 1) {
    const day = addDays(monday, d);
    for (const [userId, [a, b, station]] of Object.entries(plan)) {
      if ((d + 14) % 7 === 0 && userId !== 's-faisal') continue;
      if (away(userId, day)) continue;
      s.rota.push({ id: uid(), userId, startsAt: fromPk(day, a), endsAt: fromPk(b <= a ? addDays(day, 1) : day, b), station, note: '' });
    }
  }
  // finished times for the shifts of the last 12 days, a few minutes either side of the plan. Sana missed one.
  const since = ms(fromPk(addDays(today, -12))), cutoff = Date.now() - 30 * 60_000;
  const inNow = { 's-ayesha': Date.now() - 95 * 60_000, 's-faisal': Date.now() - 52 * 60_000 };
  s.rota.filter((r) => ms(r.startsAt) >= since && ms(r.endsAt) + 15 * 60_000 <= Math.min(cutoff, inNow[r.userId] ?? cutoff)).forEach((r, i) => {
    if (r.userId === 's-sana' && i % 9 === 4) return;
    const wobble = ((i * 7) % 11) - 4;
    s.att.push({ id: uid(), userId: r.userId, branchId: 'gulberg', in: new Date(ms(r.startsAt) + wobble * 60_000).toISOString(), out: new Date(ms(r.endsAt) + (wobble + 6) * 60_000).toISOString(),
      break: r.userId === 's-faisal' ? 45 : 30, note: '', source: 'pin' });
  });
  // in right now
  for (const [userId, at] of Object.entries(inNow)) s.att.push({ id: uid(), userId, branchId: 'gulberg', in: new Date(at).toISOString(), out: null, break: 0, note: '', source: 'pin' });
  s.pay = { 's-ayesha': { kind: 'monthly', amount: 45000 }, 's-hamza': { kind: 'monthly', amount: 38000 }, 's-sana': { kind: 'daily', amount: 1600 }, 's-faisal': { kind: 'monthly', amount: 65000 } };
  s.items.push({ id: uid(), userId: 's-hamza', month: monthOf(today), kind: 'advance', amount: 5000, note: 'Asked on the 10th', at: ago(9000) });
  s.items.push({ id: uid(), userId: 's-faisal', month: monthOf(today), kind: 'bonus', amount: 3000, note: 'Busy Friday', at: ago(4000) });
  return s;
}
const store = () => (globalThis.__dashTeamTime ??= seed());

const entry = (a) => ({ ...a, name: nameOf(a.userId), minutes: a.out ? Math.round((ms(a.out) - ms(a.in)) / 60_000) - a.break : null });
const shift = (r) => ({ ...r, name: nameOf(r.userId) });
const leave = (l) => ({ ...l, name: nameOf(l.userId), days: Math.round((ms(`${l.to}T12:00:00Z`) - ms(`${l.from}T12:00:00Z`)) / 86_400_000) + 1 });
const staffList = (branchId) => members().filter((m) => !m.branchId || m.branchId === branchId)
  .map((m) => ({ userId: m.userId, name: m.name, role: m.role, station: m.station, branchId: m.branchId, hasPin: m.hasPin, canManage: canManage(m.userId), isMe: false }));

/* ---------- attendance */
export function sampleAttendance(branchId, from, to) {
  const s = store(), day = ms(serviceDayStart()), today = pkDate(serviceDayStart());
  return {
    boss: true, dayStart: new Date(day).toISOString(), staff: staffList(branchId),
    open: s.att.filter((a) => !a.out).map(entry),
    today: s.att.filter((a) => ms(a.in) >= day && ms(a.in) < day + 24 * H).map(entry),
    entries: s.att.filter((a) => ms(a.in) >= ms(from) && ms(a.in) < ms(to)).sort((a, b) => ms(b.in) - ms(a.in)).map(entry),
    shifts: s.rota.filter((r) => ms(r.startsAt) < day + 24 * H && ms(r.endsAt) > day).sort((a, b) => ms(a.startsAt) - ms(b.startsAt)).map(shift),
    leave: s.leave.filter((l) => l.status === 'approved' && l.from <= today && l.to >= today).map(leave),
  };
}

export function sampleClock(userId, pin) {
  const ok = sampleCheckPin(userId, pin);
  if (!ok.ok) return ok;
  const s = store();
  let e = s.att.find((a) => a.userId === userId && !a.out), fixedOld = false;
  if (e && Date.now() - ms(e.in) > 16 * H) { e.out = new Date(ms(e.in) + 16 * H).toISOString(); e.note = `${e.note} No clock-out, please check the time.`.trim(); e = null; fixedOld = true; }
  if (!e) {
    e = { id: uid(), userId, branchId: 'gulberg', in: new Date().toISOString(), out: null, break: 0, note: '', source: 'pin' };
    s.att.push(e);
    return { ok: true, action: 'in', name: ok.name, entry: entry(e), fixedOld };
  }
  if (Date.now() - ms(e.in) < 2 * 60_000) return { ok: true, action: 'already', name: ok.name, entry: entry(e) };
  e.out = new Date().toISOString();
  return { ok: true, action: 'out', name: ok.name, entry: entry(e) };
}

export function sampleTimeSave(id, { userId, inAt, outAt, breakMin, note }) {
  const s = store();
  const e = id ? s.att.find((a) => a.id === id) : null;
  if (id && !e) throw new Error('Time not found');
  const who = e?.userId ?? userId;
  must(who, 'change their time');
  if (ms(inAt) > Date.now() + 5 * 60_000) throw new Error('Clock-in cannot be in the future');
  if (outAt && (ms(outAt) <= ms(inAt) || ms(outAt) - ms(inAt) > 24 * H)) throw new Error('Clock-out must be after clock-in, within 24 hours');
  if (outAt && ms(outAt) > Date.now() + 5 * 60_000) throw new Error('Clock-out cannot be in the future');
  if (outAt && breakMin >= (ms(outAt) - ms(inAt)) / 60_000) throw new Error('The break is longer than the time worked');
  if (s.att.some((a) => a.userId === who && a.id !== id && overlap(a.in, a.out ?? new Date().toISOString(), inAt, outAt ?? new Date().toISOString()))) throw new Error('This overlaps another time for them');
  if (!outAt && s.att.some((a) => a.userId === who && a.id !== id && !a.out)) throw new Error('They are already clocked in. Clock them out first.');
  const v = { in: inAt, out: outAt, break: breakMin, note };
  if (e) { Object.assign(e, v); return entry(e); }
  const n = { id: uid(), userId: who, branchId: 'gulberg', ...v, source: 'manager' };
  s.att.push(n);
  return entry(n);
}
export function sampleTimeDelete(id) {
  const s = store(), i = s.att.findIndex((a) => a.id === id);
  if (i < 0) return;
  must(s.att[i].userId, 'remove their time');
  s.att.splice(i, 1);
}

/* ---------- shifts and leave */
export function sampleRota(branchId, from, to) {
  const s = store(), f = pkDate(from), t = pkDate(to), now = pkDate();
  return {
    boss: true, staff: staffList(branchId),
    shifts: s.rota.filter((r) => ms(r.startsAt) >= ms(from) && ms(r.startsAt) < ms(to)).sort((a, b) => ms(a.startsAt) - ms(b.startsAt)).map(shift),
    leave: s.leave.filter((l) => ['requested', 'approved'].includes(l.status) && l.from <= t && l.to >= f).sort((a, b) => a.from.localeCompare(b.from)).map(leave),
    requests: s.leave.filter((l) => l.status === 'requested' && l.to >= addDays(now, -7)).sort((a, b) => a.from.localeCompare(b.from)).map(leave),
  };
}

export function sampleShiftSave(id, { userId, startsAt, endsAt, station, note }) {
  const s = store();
  const r = id ? s.rota.find((x) => x.id === id) : null;
  if (id && !r) throw new Error('Shift not found');
  if (r) must(r.userId, 'change their shifts');
  must(userId, 'plan their shifts');
  if (ms(endsAt) <= ms(startsAt) || ms(endsAt) - ms(startsAt) > 16 * H) throw new Error('A shift ends after it starts, and lasts at most 16 hours');
  if (s.rota.some((x) => x.userId === userId && x.id !== id && overlap(x.startsAt, x.endsAt, startsAt, endsAt))) throw new Error('They already have a shift at that time');
  const day = pkDate(startsAt);
  if (s.leave.some((l) => l.userId === userId && l.status === 'approved' && l.from <= day && l.to >= day)) throw new Error('They are on leave that day');
  const v = { userId, startsAt, endsAt, station, note };
  if (r) { Object.assign(r, v); return shift(r); }
  const n = { id: uid(), ...v };
  s.rota.push(n);
  return shift(n);
}
export function sampleShiftDelete(id) {
  const s = store(), i = s.rota.findIndex((r) => r.id === id);
  if (i < 0) return;
  must(s.rota[i].userId, 'remove their shifts');
  s.rota.splice(i, 1);
}
export function sampleCopyWeek(week) {
  const s = store(), w = ms(week), add = (t) => new Date(ms(t) + 7 * 24 * H).toISOString();
  let n = 0;
  for (const r of s.rota.filter((x) => ms(x.startsAt) >= w - 7 * 24 * H && ms(x.startsAt) < w)) {
    if (!canManage(r.userId)) continue;
    const a = add(r.startsAt), b = add(r.endsAt), day = pkDate(a);
    if (s.rota.some((x) => x.userId === r.userId && overlap(x.startsAt, x.endsAt, a, b))) continue;
    if (s.leave.some((l) => l.userId === r.userId && l.status === 'approved' && l.from <= day && l.to >= day)) continue;
    s.rota.push({ ...r, id: uid(), startsAt: a, endsAt: b });
    n += 1;
  }
  return n;
}

export function sampleLeaveSave({ userId, kind, from, to, note }) {
  const s = store();
  if (!person(userId)) throw new Error('This person is not on the team');
  if (from < addDays(pkDate(), -31)) throw new Error('That is too far back');
  if (s.leave.some((l) => l.userId === userId && ['requested', 'approved'].includes(l.status) && l.from <= to && l.to >= from)) throw new Error('They already have leave on some of these days');
  const boss = canManage(userId);
  const l = { id: uid(), userId, kind, from, to, note, status: boss ? 'approved' : 'requested', createdAt: new Date().toISOString(), decidedBy: boss ? 'You' : null };
  s.leave.push(l);
  return leave(l);
}
export function sampleLeaveDecide(id, status) {
  const l = store().leave.find((x) => x.id === id);
  if (!l) throw new Error('Leave not found');
  must(l.userId, 'decide');
  if (['approved', 'declined'].includes(status) && l.status !== 'requested') throw new Error('This leave was already decided');
  if (status === 'cancelled' && !['requested', 'approved'].includes(l.status)) throw new Error('This leave is already closed');
  Object.assign(l, { status, decidedBy: 'You' });
  return leave(l);
}

/* ---------- payroll */
function payCalc(userId, month) {
  const s = store(), p = s.pay[userId];
  const from = ms(fromPk(month)), to = ms(fromPk(addMonths(month, 1))), end = addDays(addMonths(month, 1), -1), mdays = daysInMonth(month);
  const done = s.att.filter((a) => a.userId === userId && a.out && ms(a.in) >= from && ms(a.in) < to);
  const min = done.reduce((x, a) => x + (ms(a.out) - ms(a.in)) / 60_000 - a.break, 0);
  const days = new Set(done.map((a) => pkDate(a.in))).size;
  const unpaid = s.leave.filter((l) => l.userId === userId && l.status === 'approved' && l.kind === 'unpaid' && l.from <= end && l.to >= month)
    .reduce((x, l) => x + leave({ ...l, from: l.from < month ? month : l.from, to: l.to > end ? end : l.to }).days, 0);
  const sum = (k) => s.items.filter((i) => i.userId === userId && i.month === month && i.kind === k).reduce((x, i) => x + i.amount, 0);
  const bonus = sum('bonus'), deduction = sum('deduction'), advance = sum('advance');
  let base = 0, leaveCut = 0;
  if (p?.kind === 'monthly') { base = p.amount; leaveCut = Math.round((p.amount / mdays) * Math.min(unpaid, mdays)); }
  else if (p?.kind === 'daily') base = p.amount * days;
  else if (p?.kind === 'hourly') base = Math.round((p.amount * min) / 60);
  return { payKind: p?.kind ?? null, rate: p?.amount ?? null, hours: Math.round(min / 0.6) / 100, days, unpaidDays: unpaid, base, leaveCut, bonus, deduction, advance, net: Math.max(0, base - leaveCut + bonus - deduction - advance) };
}

export function samplePayroll(month) {
  const s = store();
  return {
    month, isOwner: false,
    people: members().filter((m) => canManage(m.userId)).map((m) => ({
      userId: m.userId, name: m.name, role: m.role, branch: m.branch, pay: s.pay[m.userId] ?? null, calc: payCalc(m.userId, month),
      slip: s.slips.find((x) => x.userId === m.userId && x.month === month) ?? null,
      items: s.items.filter((i) => i.userId === m.userId && i.month === month),
    })),
  };
}
const paid = (userId, month) => store().slips.some((x) => x.userId === userId && x.month === month);
export function sampleSetPay(userId, kind, amount) {
  must(userId, 'set their pay');
  store().pay[userId] = { kind, amount };
  return { kind, amount };
}
export function samplePayItem(userId, month, kind, amount, note) {
  must(userId, 'change their pay');
  if (paid(userId, month)) throw new Error('This month is already paid');
  const i = { id: uid(), userId, month, kind, amount, note, at: new Date().toISOString() };
  store().items.push(i);
  return i;
}
export function samplePayItemDelete(id) {
  const s = store(), i = s.items.findIndex((x) => x.id === id);
  if (i < 0) return;
  must(s.items[i].userId, 'change their pay');
  if (paid(s.items[i].userId, s.items[i].month)) throw new Error('This month is already paid');
  s.items.splice(i, 1);
}
export function samplePay(userId, month, method) {
  must(userId, 'pay them');
  if (month > monthOf()) throw new Error('You cannot pay a month that has not started');
  if (paid(userId, month)) throw new Error('This month is already paid');
  const c = payCalc(userId, month);
  if (!c.payKind) throw new Error('Set their pay first');
  const s = store(), p = person(userId);
  const x = { id: uid(), no: s.slipNo++, userId, name: p.name, role: p.role, month, ...c, method, paidAt: new Date().toISOString(), paidBy: 'You' };
  s.slips.push(x);
  return x;
}
export function sampleUnpay() {
  throw new Error('Only an owner can undo a payment');
}
