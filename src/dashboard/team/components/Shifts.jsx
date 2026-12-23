'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Select } from '@/dashboard/components/Select';
import { CaretLeft, CaretRight, Check, Copy, Plus, Trash, Umbrella, X } from '@phosphor-icons/react';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { Modal, useAct, useLiveRefresh } from '@/dashboard/waiter-and-cashier/components/ui';
import { roleName } from '@/dashboard/lib/roles';
import { addDays, pkClock, pkDate, pkDay, pkTime } from '@/dashboard/lib/when';
import { copyWeekAction, leaveDecideAction, leaveSaveAction, shiftDeleteAction, shiftSaveAction } from '@/dashboard/team/lib/actions';
import { LEAVE, LEAVE_STATUS, hm, weekDays } from '@/dashboard/team/lib/team';

const field = 'h-10 w-full rounded-[8px] border border-[#d5d5da] bg-white px-3 text-sm outline-none focus:border-[var(--color-base)]';
const labelCls = 'block text-xs font-semibold text-[#5f5f66]';
const noon = (date) => `${date}T12:00:00+05:00`;
const short = (t) => pkTime(t).replace(':00', '');
const len = (s) => (new Date(s.endsAt).getTime() - new Date(s.startsAt).getTime()) / 60_000;
const leaveOn = (leave, userId, date) => leave.find((l) => l.userId === userId && l.from <= date && l.to >= date);
const dayRange = (l) => (l.from === l.to ? pkDay(noon(l.from)) : `${pkDay(noon(l.from))} to ${pkDay(noon(l.to))}`);

/** Week grid of shifts (people down the side, days across) and the leave panel. */
export function Shifts({ d, week, thisWeek, today }) {
  useLiveRefresh(30000);
  const { act, busy, toast } = useAct();
  const [form, setForm] = useState(null);
  const [leaveForm, setLeaveForm] = useState(false);
  const days = weekDays(week);
  const href = (w) => `/dashboard/shifts?week=${w}`;
  const done = (m) => { setForm(null); setLeaveForm(false); act('noop', async () => ({ ok: true }), m); };
  const copy = () => { if (confirm('Copy last week’s shifts into this week? Shifts that clash or fall on leave are skipped.')) act('copy', () => copyWeekAction(week), null).then((r) => r?.ok && act('noop', async () => ({ ok: true }), r.data ? `${r.data} shifts copied` : 'Nothing to copy')); };
  const decide = (l, status, label) => act(`${l.id}:${status}`, () => leaveDecideAction(l.id, status), label);
  const canFor = (userId) => d.staff.find((p) => p.userId === userId)?.canManage;
  const me = d.staff.find((p) => p.isMe);
  const approved = d.leave.filter((l) => l.status === 'approved');

  return (
    <div className="space-y-6 p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 rounded-[10px] bg-white p-1 ring-1 ring-[#e6e6e9]">
          <Link href={href(addDays(week, -7))} aria-label="Week before" className="grid size-8 place-items-center rounded-[8px] hover:bg-[#f5f5f6]"><CaretLeft className="size-4" /></Link>
          <span className="px-2 text-sm font-semibold">{pkDay(noon(days[0]))} to {pkDay(noon(days[6]))}</span>
          <Link href={href(addDays(week, 7))} aria-label="Week after" className="grid size-8 place-items-center rounded-[8px] hover:bg-[#f5f5f6]"><CaretRight className="size-4" /></Link>
          {week !== thisWeek ? <Link href={href(thisWeek)} className="px-2 text-sm font-semibold text-[var(--color-base)] hover:underline">This week</Link> : null}
        </div>
        {d.boss ? <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" onClick={copy} disabled={busy === 'copy'} className={BTN.line}><Copy className="size-4" />{busy === 'copy' ? 'Copying …' : 'Copy last week'}</button>
          <button type="button" onClick={() => setForm({ s: null, userId: d.staff.find((p) => p.canManage)?.userId, date: days.includes(today) ? today : days[0] })} className={BTN.gold}><Plus className="size-4" />Add shift</button>
        </div> : null}
      </div>

      <section aria-label="Shifts this week" className="overflow-x-auto rounded-[14px] bg-white ring-1 ring-[#e6e6e9]">
        <table className="w-full min-w-[960px] table-fixed text-sm">
          <thead>
            <tr className="border-b border-[#efeff1] text-left text-xs text-[#8e8e95]">
              <th className="w-[190px] px-4 py-3 font-semibold">Person</th>
              {days.map((x) => <th key={x} className={`px-2 py-3 font-semibold ${x === today ? 'text-[var(--color-base)]' : ''}`}>{pkDay(noon(x))}{x === today ? <span className="ml-1 rounded-full bg-gold px-1.5 py-0.5 text-[10px] text-ink">Today</span> : null}</th>)}
              <th className="w-[80px] px-3 py-3 text-right font-semibold">Hours</th>
            </tr>
          </thead>
          <tbody>
            {d.staff.map((p) => {
              const mine = d.shifts.filter((s) => s.userId === p.userId);
              return (
                <tr key={p.userId} className="border-b border-[#f5f5f6] align-top last:border-0">
                  <th scope="row" className="px-4 py-3 text-left font-normal"><span className="block truncate font-semibold">{p.name}</span><span className="block truncate text-xs text-[#8e8e95]">{roleName(p.role)}{p.station ? `, ${p.station}` : ''}</span></th>
                  {days.map((x) => {
                    const here = mine.filter((s) => pkDate(s.startsAt) === x);
                    const l = leaveOn(d.leave, p.userId, x);
                    return (
                      <td key={x} className={`px-1.5 py-2 ${x === today ? 'bg-[#fffaf0]' : ''}`}>
                        <div className="space-y-1">
                          {l ? <span className={`block truncate rounded-[6px] px-2 py-1 text-[11px] font-semibold ${l.status === 'approved' ? 'bg-[#e6eefc] text-[#1f4fa8]' : 'border border-dashed border-[#e0b453] bg-[#fff8e8] text-[#855300]'}`} title={`${LEAVE[l.kind]}: ${LEAVE_STATUS[l.status]}`}>{l.status === 'approved' ? LEAVE[l.kind] : 'Leave asked'}</span> : null}
                          {here.map((s) => (
                            <button key={s.id} type="button" disabled={!p.canManage} onClick={() => setForm({ s, userId: s.userId, date: x })} className="block w-full rounded-[6px] bg-[var(--color-base)] px-2 py-1 text-left text-[11px] text-cream enabled:hover:bg-[var(--color-raise)]" title={s.note || undefined}>
                              <span className="block font-semibold">{short(s.startsAt)} to {short(s.endsAt)}</span>{s.station ? <span className="block truncate text-blush">{s.station}</span> : null}
                            </button>
                          ))}
                          {p.canManage && !(l?.status === 'approved') ? <button type="button" onClick={() => setForm({ s: null, userId: p.userId, date: x })} aria-label={`Add a shift for ${p.name} on ${pkDay(noon(x))}`} className="grid h-7 w-full place-items-center rounded-[6px] text-[#b5b5bb] hover:bg-[#f5f5f6] hover:text-[var(--color-base)]"><Plus className="size-3.5" /></button> : null}
                        </div>
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-right font-semibold">{mine.length ? hm(mine.reduce((a, s) => a + len(s), 0)) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="leave-h" className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-[14px] bg-white p-4 ring-1 ring-[#e6e6e9] lg:p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 id="leave-h" className="font-display text-2xl text-[var(--color-base)]">Leave to decide</h2>
            <button type="button" onClick={() => setLeaveForm(true)} className={BTN.line}><Umbrella className="size-4" />{d.boss ? 'Add leave' : 'Ask for leave'}</button>
          </div>
          {d.requests.length ? (
            <ul className="mt-3 divide-y divide-[#f0f0f2]">
              {d.requests.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{l.name}</span>
                    <span className="block text-sm text-[#5f5f66]">{LEAVE[l.kind]}, {dayRange(l)} ({l.days} {l.days === 1 ? 'day' : 'days'})</span>
                    {l.note ? <span className="block text-xs text-[#8e8e95]">“{l.note}”</span> : null}
                  </span>
                  {canFor(l.userId) ? <>
                    <button type="button" disabled={!!busy} onClick={() => decide(l, 'approved', `Leave approved for ${l.name}`)} className={BTN.green}><Check className="size-4" />Approve</button>
                    <button type="button" disabled={!!busy} onClick={() => decide(l, 'declined', 'Leave declined')} className={BTN.red}><X className="size-4" />Decline</button>
                  </> : l.userId === me?.userId ? <button type="button" disabled={!!busy} onClick={() => decide(l, 'cancelled', 'Request taken back')} className={BTN.red}>Take back</button> : <span className="text-xs text-[#8e8e95]">Their manager decides</span>}
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 rounded-[10px] bg-[#fafafa] p-5 text-center text-sm text-[#5f5f66]">No leave waiting for a yes.</p>}
        </div>
        <div className="rounded-[14px] bg-white p-4 ring-1 ring-[#e6e6e9] lg:p-5">
          <h2 className="font-display text-2xl text-[var(--color-base)]">Away this week</h2>
          {approved.length ? (
            <ul className="mt-3 divide-y divide-[#f0f0f2]">
              {approved.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{l.name}</span>
                    <span className="block text-sm text-[#5f5f66]">{LEAVE[l.kind]}, {dayRange(l)}</span>
                    {l.decidedBy ? <span className="block text-xs text-[#8e8e95]">Approved by {l.decidedBy}</span> : null}
                  </span>
                  {canFor(l.userId) ? <button type="button" disabled={!!busy} onClick={() => { if (confirm(`Cancel ${l.name}’s leave?`)) decide(l, 'cancelled', 'Leave cancelled'); }} className={BTN.red}>Cancel leave</button> : null}
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 rounded-[10px] bg-[#fafafa] p-5 text-center text-sm text-[#5f5f66]">Nobody is on leave this week.</p>}
        </div>
      </section>

      {form ? <ShiftForm d={d} f={form} onClose={() => setForm(null)} onDone={done} act={act} /> : null}
      {leaveForm ? <LeaveForm d={d} today={today} onClose={() => setLeaveForm(false)} onDone={done} /> : null}
      {toast}
    </div>
  );
}

/** Add or change a shift. An end before the start is after midnight. */
function ShiftForm({ d, f, onClose, onDone, act }) {
  const people = d.staff.filter((p) => p.canManage);
  const s = f.s;
  const last = (userId) => [...d.shifts].reverse().find((x) => x.userId === userId);
  const pre = (userId) => { const l = last(userId), p = d.staff.find((x) => x.userId === userId); return l ? { start: pkClock(l.startsAt), end: pkClock(l.endsAt), station: l.station } : { start: '16:00', end: '00:00', station: p?.station ?? '' }; };
  const [v, setV] = useState(s
    ? { userId: s.userId, date: pkDate(s.startsAt), start: pkClock(s.startsAt), end: pkClock(s.endsAt), station: s.station, note: s.note }
    : { userId: f.userId ?? '', date: f.date, ...pre(f.userId), note: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (x) => setV((o) => ({ ...o, [k]: x.target.value, ...(k === 'userId' && !s ? pre(x.target.value) : {}) }));
  const submit = async (x) => {
    x.preventDefault();
    setBusy(true); setErr('');
    const r = await shiftSaveAction(s?.id ?? null, v);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone(s ? 'Shift saved' : 'Shift added');
  };
  const remove = async () => { if (!confirm('Remove this shift?')) return; onClose(); act(`del:${s.id}`, () => shiftDeleteAction(s.id), 'Shift removed'); };
  return (
    <Modal onClose={onClose} label={s ? 'Change shift' : 'Add shift'}>
      <form onSubmit={submit} className="space-y-3 rounded-[16px] bg-white p-5">
        <h2 className="font-display text-2xl text-[var(--color-base)]">{s ? `${s.name}’s shift` : 'Add shift'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={`${labelCls} sm:col-span-2`}>Person<Select required value={v.userId} onChange={set('userId')} className={`${field} mt-1`}>{people.map((p) => <option key={p.userId} value={p.userId}>{p.name}, {roleName(p.role)}</option>)}</Select></label>
          <label className={labelCls}>Day<input required type="date" value={v.date} onChange={set('date')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Station<input maxLength={40} value={v.station} onChange={set('station')} placeholder="Tables 1 to 6, Grill …" className={`${field} mt-1`} /></label>
          <label className={labelCls}>Starts<input required type="time" step={900} value={v.start} onChange={set('start')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Ends<input required type="time" step={900} value={v.end} onChange={set('end')} className={`${field} mt-1`} /><span className="mt-1 block font-normal text-[#8e8e95]">Before the start means after midnight. At most 16 hours.</span></label>
          <label className={`${labelCls} sm:col-span-2`}>Note<input maxLength={200} value={v.note} onChange={set('note')} className={`${field} mt-1`} /></label>
        </div>
        {err ? <p role="alert" className="rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {s ? <button type="button" onClick={remove} className={`${BTN.red} mr-auto`}><Trash className="size-4" />Remove</button> : null}
          <button type="button" onClick={onClose} className={BTN.line}>Close</button><button disabled={busy} className={BTN.gold}>{busy ? 'Saving …' : 'Save shift'}</button>
        </div>
      </form>
    </Modal>
  );
}

/** Leave for someone you manage is approved straight away; asking for your own waits for your manager. */
function LeaveForm({ d, today, onClose, onDone }) {
  const people = d.staff.filter((p) => p.canManage || p.isMe);
  const [v, setV] = useState({ userId: people[0]?.userId ?? '', kind: 'annual', from: addDays(today, 1), to: addDays(today, 1), note: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (x) => setV((o) => ({ ...o, [k]: x.target.value, ...(k === 'from' && o.to < x.target.value ? { to: x.target.value } : {}) }));
  const boss = d.staff.find((p) => p.userId === v.userId)?.canManage;
  const submit = async (x) => {
    x.preventDefault();
    setBusy(true); setErr('');
    const r = await leaveSaveAction(v);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone(r.data?.status === 'approved' ? 'Leave added and approved' : 'Leave asked for. Your manager will decide.');
  };
  return (
    <Modal onClose={onClose} label="Leave">
      <form onSubmit={submit} className="space-y-3 rounded-[16px] bg-white p-5">
        <h2 className="font-display text-2xl text-[var(--color-base)]">{d.boss ? 'Add leave' : 'Ask for leave'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={`${labelCls} sm:col-span-2`}>Person<Select required value={v.userId} onChange={set('userId')} className={`${field} mt-1`}>{people.map((p) => <option key={p.userId} value={p.userId}>{p.isMe ? `${p.name} (you)` : p.name}</option>)}</Select></label>
          <label className={`${labelCls} sm:col-span-2`}>Kind<Select value={v.kind} onChange={set('kind')} className={`${field} mt-1`}>{Object.entries(LEAVE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
            {v.kind === 'unpaid' ? <span className="mt-1 block font-normal text-[#855300]">Unpaid days are taken off a monthly pay on Payroll.</span> : null}</label>
          <label className={labelCls}>First day<input required type="date" min={addDays(today, -31)} value={v.from} onChange={set('from')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Last day<input required type="date" min={v.from} value={v.to} onChange={set('to')} className={`${field} mt-1`} /></label>
          <label className={`${labelCls} sm:col-span-2`}>Note<input maxLength={300} value={v.note} onChange={set('note')} placeholder="Wedding in the family" className={`${field} mt-1`} /></label>
        </div>
        <p className="text-xs text-[#8e8e95]">{boss ? 'You manage this person, so it is approved straight away.' : 'Their manager gets it to approve.'}</p>
        {err ? <p role="alert" className="rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
        <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={onClose} className={BTN.line}>Close</button><button disabled={busy || !people.length} className={BTN.gold}>{busy ? 'Saving …' : 'Save leave'}</button></div>
      </form>
    </Modal>
  );
}
