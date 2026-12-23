'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Select } from '@/dashboard/components/Select';
import { Backspace, CaretLeft, CaretRight, CheckCircle, PencilSimple, Plus, SignIn, SignOut, Trash, Umbrella, Warning } from '@phosphor-icons/react';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { Modal, useAct, useLiveRefresh, useNow } from '@/dashboard/waiter-and-cashier/components/ui';
import { roleName } from '@/dashboard/lib/roles';
import { addDays, pkClock, pkDate, pkDay, pkTime } from '@/dashboard/lib/when';
import { clockAction, timeDeleteAction, timeSaveAction } from '@/dashboard/team/lib/actions';
import { hm, initials, worked } from '@/dashboard/team/lib/team';

const field = 'h-10 w-full rounded-[8px] border border-[#d5d5da] bg-white px-3 text-sm outline-none focus:border-[var(--color-base)]';
const labelCls = 'block text-xs font-semibold text-[#5f5f66]';
const TONE = { in: 'bg-[#e3f4eb] text-[#1c7549]', late: 'bg-[#fdecea] text-[#b82118]', leave: 'bg-[#e6eefc] text-[#1f4fa8]', done: 'bg-[#f0f0f2] text-[#3a3a3e]', off: 'bg-[#f0f0f2] text-[#8e8e95]', due: 'bg-[#fff1d1] text-[#855300]' };

/** Where one person stands today, for their tile on the clock board. */
function standing(p, d, late, now) {
  const open = d.open.find((e) => e.userId === p.userId);
  if (open) return { tone: 'in', label: `In since ${pkTime(open.in)}`, sub: hm(worked(open, now)) };
  const leave = d.leave.find((l) => l.userId === p.userId);
  if (leave) return { tone: 'leave', label: 'On leave', sub: leave.to > pkDate() ? `Back after ${pkDay(`${leave.to}T12:00:00+05:00`)}` : 'Today only' };
  const shift = d.shifts.find((s) => s.userId === p.userId);
  if (late.includes(p.userId)) return { tone: 'late', label: 'Late', sub: `Shift started ${pkTime(shift?.startsAt)}` };
  const done = d.today.filter((e) => e.userId === p.userId && e.out);
  if (done.length) return { tone: 'done', label: 'Clocked out', sub: `${hm(done.reduce((x, e) => x + worked(e, now), 0))} today` };
  if (shift && new Date(shift.startsAt).getTime() > now) return { tone: 'due', label: `Shift at ${pkTime(shift.startsAt)}`, sub: shift.station || 'Until ' + pkTime(shift.endsAt) };
  return { tone: 'off', label: shift ? 'Shift over' : 'Not on today', sub: p.station || roleName(p.role) };
}

/** Clock board (everyone) and the time sheet for a week (owners and managers). */
export function Attendance({ d, week, thisWeek, lateIds }) {
  useLiveRefresh(20000);
  const now = useNow(30000);
  const { act, busy, toast } = useAct();
  const [pin, setPin] = useState(null);
  const [edit, setEdit] = useState(null);
  return (
    <div className="space-y-6 p-5 lg:p-6">
      <section aria-labelledby="clock-h">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h2 id="clock-h" className="font-display text-2xl text-[var(--color-base)]">Clock in and out</h2><p className="text-sm text-[#5f5f66]">Tap your name and type your PIN. Tap again at the end of your shift.</p></div>
          <p className="text-sm font-semibold text-[#5f5f66]">{pkClock(now)}</p>
        </div>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {d.staff.map((p) => {
            const s = standing(p, d, lateIds, now);
            const isIn = s.tone === 'in';
            return (
              <li key={p.userId}>
                <button type="button" onClick={() => setPin(p)} className={`flex w-full items-center gap-3 rounded-[12px] bg-white p-3 text-left ring-1 transition hover:ring-2 hover:ring-[var(--color-base)] ${s.tone === 'late' ? 'ring-[#d92b20]' : 'ring-[#e6e6e9]'}`}>
                  <span className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold ${isIn ? 'bg-[#1c7549] text-white' : 'bg-[#fbf3e1] text-[#8a6a12]'}`}>{initials(p.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.name}</span>
                    <span className="block truncate text-xs text-[#8e8e95]">{roleName(p.role)}{p.station ? `, ${p.station}` : ''}</span>
                  </span>
                  <span className="text-right">
                    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[s.tone]}`}>{s.label}</span>
                    <span className="mt-1 block text-[11px] text-[#8e8e95]">{s.sub}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {d.boss ? <TimeSheet d={d} week={week} thisWeek={thisWeek} now={now} act={act} busy={busy} onEdit={setEdit} /> : null}

      {pin ? <PinPad p={pin} isIn={d.open.some((e) => e.userId === pin.userId)} onClose={() => setPin(null)} act={act} /> : null}
      {edit ? <TimeForm d={d} e={edit.e} onClose={() => setEdit(null)} onDone={(m) => { setEdit(null); act('noop', async () => ({ ok: true }), m); }} /> : null}
      {toast}
    </div>
  );
}

/** Four dots and a number pad. The keyboard works too. Sends the PIN as soon as the fourth digit is in. */
function PinPad({ p, isIn, onClose, act }) {
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const [sending, setSending] = useState(false);
  const press = (k) => { if (sending) return; setErr(''); setV((x) => (k === 'back' ? x.slice(0, -1) : k === 'clear' ? '' : (x + k).slice(0, 4))); };
  useEffect(() => {
    const k = (e) => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('back'); };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  });
  useEffect(() => {
    if (v.length !== 4) return;
    setSending(true);
    (async () => {
      const r = await clockAction(p.userId, v);
      setSending(false);
      if (!r.ok) { setErr(r.error); setV(''); return; }
      const first = p.name.split(' ')[0], x = r.data;
      const msg = x.action === 'in' ? `${first} clocked in at ${pkTime(x.entry.in)}${x.fixedOld ? '. Their last time had no clock-out, please check it.' : ''}`
        : x.action === 'out' ? `${first} clocked out. ${hm(x.entry.minutes)} today.` : `${first} is already clocked in`;
      onClose();
      act('noop', async () => ({ ok: true }), msg);
    })();
  }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal onClose={onClose} label={`PIN for ${p.name}`}>
      <div className="mx-auto max-w-[360px] rounded-[16px] bg-white p-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-[#fbf3e1] text-lg font-bold text-[#8a6a12]">{initials(p.name)}</span>
        <h2 className="mt-3 font-display text-2xl text-[var(--color-base)]">{p.name}</h2>
        <p className="text-sm text-[#5f5f66]">{isIn ? 'Type your PIN to clock out' : 'Type your PIN to clock in'}</p>
        {!p.hasPin ? <p className="mt-3 rounded-[8px] bg-[#fff1d1] px-3 py-2 text-sm text-[#855300]">No PIN yet. Use Switch person to set one first.</p> : null}
        <div className="mt-5 flex justify-center gap-3" aria-label={`${v.length} of 4 digits`}>
          {[0, 1, 2, 3].map((i) => <span key={i} className={`size-4 rounded-full ${i < v.length ? 'bg-[var(--color-base)]' : 'bg-[#e6e6e9]'}`} />)}
        </div>
        <p role="alert" className="mt-3 min-h-5 text-sm font-medium text-[#b82118]">{sending ? <span className="text-[#5f5f66]">Checking …</span> : err}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'].map((k) => (
            <button key={k} type="button" onClick={() => press(k)} disabled={sending} aria-label={k === 'back' ? 'Delete a digit' : k === 'clear' ? 'Clear' : k}
              className={`h-14 rounded-[12px] text-xl font-semibold ${k.length > 1 ? 'text-sm text-[#5f5f66] hover:bg-[#f5f5f6]' : 'bg-[#f5f5f6] hover:bg-[#ebebee]'}`}>
              {k === 'back' ? <Backspace className="mx-auto size-6" /> : k === 'clear' ? 'Clear' : k}
            </button>
          ))}
        </div>
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#8e8e95]">{isIn ? <SignOut className="size-4" /> : <SignIn className="size-4" />}5 wrong tries lock the PIN for 5 minutes</p>
      </div>
    </Modal>
  );
}

/** Times for one week: a total per person, then every time with edit and remove. */
function TimeSheet({ d, week, thisWeek, now, act, busy, onEdit }) {
  const href = (w) => `/dashboard/attendance?week=${w}`;
  const people = d.staff.map((p) => {
    const mine = d.entries.filter((e) => e.userId === p.userId);
    return { ...p, minutes: mine.reduce((x, e) => x + worked(e, now), 0), days: new Set(mine.map((e) => pkDate(e.in))).size, flagged: mine.some((e) => /No clock-out/.test(e.note)) };
  });
  const remove = (e) => { if (confirm(`Remove ${e.name}’s time on ${pkDay(e.in)}?`)) act(`del:${e.id}`, () => timeDeleteAction(e.id), 'Time removed'); };
  return (
    <section aria-labelledby="sheet-h" className="rounded-[14px] bg-white p-4 ring-1 ring-[#e6e6e9] lg:p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="sheet-h" className="font-display text-2xl text-[var(--color-base)]">Time sheet</h2>
        <div className="flex items-center gap-1 rounded-[10px] bg-[#f5f5f6] p-1">
          <Link href={href(addDays(week, -7))} aria-label="Week before" className="grid size-8 place-items-center rounded-[8px] hover:bg-white"><CaretLeft className="size-4" /></Link>
          <span className="px-2 text-sm font-semibold">{pkDay(`${week}T12:00:00+05:00`)} to {pkDay(`${addDays(week, 6)}T12:00:00+05:00`)}</span>
          <Link href={href(addDays(week, 7))} aria-label="Week after" className="grid size-8 place-items-center rounded-[8px] hover:bg-white"><CaretRight className="size-4" /></Link>
          {week !== thisWeek ? <Link href={href(thisWeek)} className="px-2 text-sm font-semibold text-[var(--color-base)] hover:underline">This week</Link> : null}
        </div>
        <button type="button" onClick={() => onEdit({ e: null })} className={`${BTN.gold} ml-auto`}><Plus className="size-4" />Add time</button>
      </div>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {people.map((p) => (
          <li key={p.userId} className="flex items-center gap-3 rounded-[10px] bg-[#fafafa] px-3 py-2 ring-1 ring-[#efeff1]">
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{p.name}</span><span className="text-xs text-[#8e8e95]">{p.days} {p.days === 1 ? 'day' : 'days'}</span></span>
            {p.flagged ? <Warning weight="fill" className="size-4 text-[#d92b20]" aria-label="A time needs checking" /> : null}
            <span className="font-display text-lg">{hm(p.minutes)}</span>
          </li>
        ))}
      </ul>

      {d.entries.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-[#8e8e95]"><tr className="border-b border-[#efeff1]"><th className="py-2 pr-3 font-semibold">Day</th><th className="pr-3 font-semibold">Person</th><th className="pr-3 font-semibold">In</th><th className="pr-3 font-semibold">Out</th><th className="pr-3 font-semibold">Break</th><th className="pr-3 font-semibold">Worked</th><th className="pr-3 font-semibold">Note</th><th className="sr-only">Change</th></tr></thead>
            <tbody>
              {d.entries.map((e) => {
                const can = d.staff.find((p) => p.userId === e.userId)?.canManage;
                const overnight = e.out && pkDate(e.out) !== pkDate(e.in);
                return (
                  <tr key={e.id} className="border-b border-[#f5f5f6] last:border-0">
                    <td className="py-2.5 pr-3 font-medium">{pkDay(e.in)}</td>
                    <td className="pr-3">{e.name}</td>
                    <td className="pr-3">{pkTime(e.in)}</td>
                    <td className="pr-3">{e.out ? <>{pkTime(e.out)}{overnight ? <span className="ml-1 text-xs text-[#8e8e95]">next day</span> : null}</> : <span className="inline-flex items-center gap-1 font-semibold text-[#1c7549]"><CheckCircle weight="fill" className="size-4" />Still in</span>}</td>
                    <td className="pr-3">{e.break ? `${e.break} min` : '—'}</td>
                    <td className="pr-3 font-semibold">{hm(worked(e, now))}</td>
                    <td className="max-w-[220px] truncate pr-3 text-xs text-[#5f5f66]" title={e.note}>{e.source === 'manager' ? <span className="mr-1 rounded bg-[#f0f0f2] px-1.5 py-0.5 text-[10px] font-semibold">Added by a manager</span> : null}{/No clock-out/.test(e.note) ? <span className="text-[#b82118]">{e.note}</span> : e.note}</td>
                    <td className="whitespace-nowrap text-right">
                      {can ? <>
                        <button type="button" onClick={() => onEdit({ e })} aria-label={`Change ${e.name}’s time`} className="inline-grid size-8 place-items-center rounded-[8px] text-[#5f5f66] hover:bg-[#f5f5f6]"><PencilSimple className="size-4" /></button>
                        <button type="button" disabled={busy === `del:${e.id}`} onClick={() => remove(e)} aria-label={`Remove ${e.name}’s time`} className="inline-grid size-8 place-items-center rounded-[8px] text-[#b82118] hover:bg-[#fdecea]"><Trash className="size-4" /></button>
                      </> : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="mt-6 rounded-[10px] bg-[#fafafa] p-6 text-center text-sm text-[#5f5f66]"><Umbrella className="mx-auto mb-2 size-6 text-[#8e8e95]" />No times this week yet.</p>}
    </section>
  );
}

/** Add or fix a time. An out time before the in time is the next day (late shifts). Blank out time means still in. */
function TimeForm({ d, e, onClose, onDone }) {
  const people = d.staff.filter((p) => p.canManage);
  const [v, setV] = useState(e
    ? { userId: e.userId, date: pkDate(e.in), in: pkClock(e.in), out: e.out ? pkClock(e.out) : '', break: e.break, note: e.note }
    : { userId: people[0]?.userId ?? '', date: pkDate(), in: '16:00', out: '', break: 30, note: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (x) => setV((o) => ({ ...o, [k]: x.target.value }));
  const submit = async (x) => {
    x.preventDefault();
    setBusy(true); setErr('');
    const r = await timeSaveAction(e?.id ?? null, v);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone(e ? 'Time saved' : 'Time added');
  };
  return (
    <Modal onClose={onClose} label={e ? 'Change time' : 'Add time'}>
      <form onSubmit={submit} className="space-y-3 rounded-[16px] bg-white p-5">
        <h2 className="font-display text-2xl text-[var(--color-base)]">{e ? `Change ${e.name}’s time` : 'Add time'}</h2>
        <p className="text-sm text-[#5f5f66]">For someone who forgot to clock in or out. It shows on the sheet as added by a manager.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {!e ? <label className={`${labelCls} sm:col-span-2`}>Person<Select required value={v.userId} onChange={set('userId')} className={`${field} mt-1`}>{people.map((p) => <option key={p.userId} value={p.userId}>{p.name}, {roleName(p.role)}</option>)}</Select></label> : null}
          <label className={labelCls}>Day<input required type="date" max={pkDate()} value={v.date} onChange={set('date')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Break (minutes)<input type="number" min={0} max={600} step={5} value={v.break} onChange={set('break')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>In<input required type="time" value={v.in} onChange={set('in')} className={`${field} mt-1`} /></label>
          <label className={labelCls}>Out<input type="time" value={v.out} onChange={set('out')} className={`${field} mt-1`} /><span className="mt-1 block font-normal text-[#8e8e95]">Blank if still here. Before the in time means after midnight.</span></label>
          <label className={`${labelCls} sm:col-span-2`}>Note<input maxLength={200} value={v.note} onChange={set('note')} placeholder="Forgot to clock out" className={`${field} mt-1`} /></label>
        </div>
        {err ? <p role="alert" className="rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
        <div className="flex justify-end gap-2 pt-1"><button type="button" onClick={onClose} className={BTN.line}>Close</button><button disabled={busy || !people.length} className={BTN.gold}>{busy ? 'Saving …' : 'Save'}</button></div>
      </form>
    </Modal>
  );
}
