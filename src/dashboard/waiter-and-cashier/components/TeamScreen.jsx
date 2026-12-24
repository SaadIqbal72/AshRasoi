'use client';
import { useState } from 'react';
import { Select } from '@/dashboard/components/Select';
import { CheckCircle, Copy, EnvelopeSimple, LockKey, PencilSimple, Phone, Trash, User, UserPlus, WarningCircle } from '@/global/components/icons';
import { addMemberAction, editMemberAction, removeMemberAction } from '@/dashboard/waiter-and-cashier/lib/actions';
import { Modal, useAct } from './ui';
import { ROLES } from '@/dashboard/lib/roles';

const ROLE_NAME = Object.fromEntries(ROLES.map(([id, name]) => [id, name]));
const ROLE_TONE = { owner: 'bg-[var(--color-base)] text-cream', manager: 'bg-[#fbf3e1] text-[#8a6a12]', cashier: 'bg-[#e3f4eb] text-[#1c7549]', waiter: 'bg-[#e8f0fd] text-[#2453a6]', chef: 'bg-[#fff1d1] text-[#855300]', rider: 'bg-[#f0f0f2] text-[#3a3a3e]' };
const initials = (n) => String(n ?? '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?';
const box = 'h-11 w-full rounded-[8px] border border-[#d5d5da] bg-white px-3 text-sm text-[#1f1f1f] outline-none focus:border-[var(--color-base)] focus:ring-2 focus:ring-[var(--color-base)]/15';

/** Roles this person may give: owners give any, managers only the floor and kitchen roles. */
const allowedRoles = (myRole) => ROLES.filter(([id]) => myRole === 'owner' || !['owner', 'manager'].includes(id));
const canTouch = (myRole, m) => !m.isMe && (myRole === 'owner' || !['owner', 'manager'].includes(m.role));

function MemberFields({ myRole, branches, value, onChange, lockEmail, person }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const ownerPicked = value.role === 'owner';
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {person ? (
        <>
          <label><span className="mb-1.5 block text-xs font-semibold text-[#3a3a3e]">Name</span>
            <span className="relative block"><User className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8e8e95]" aria-hidden />
              <input required minLength={2} maxLength={80} value={value.name} onChange={set('name')} autoComplete="off" className={`${box} pl-9`} /></span>
          </label>
          <label><span className="mb-1.5 block text-xs font-semibold text-[#3a3a3e]">Phone <span className="font-normal text-[#8e8e95]">(optional)</span></span>
            <span className="relative block"><Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8e8e95]" aria-hidden />
              <input type="tel" inputMode="tel" maxLength={20} value={value.phone} onChange={set('phone')} placeholder="0300 1234567" autoComplete="off" className={`${box} pl-9`} /></span>
          </label>
        </>
      ) : null}
      <label className="sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-[#3a3a3e]">Email</span>
        <span className="relative block"><EnvelopeSimple className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#8e8e95]" aria-hidden />
          <input type="email" required value={value.email} onChange={set('email')} readOnly={lockEmail} placeholder="name@example.com" autoComplete="off" className={`${box} pl-9 ${lockEmail ? 'bg-[#f5f5f6] text-[#5f5f66]' : ''}`} /></span>
      </label>
      <label><span className="mb-1.5 block text-xs font-semibold text-[#3a3a3e]">Role</span>
        <Select value={value.role} onChange={set('role')} className={box}>{allowedRoles(myRole).map(([id, name, what]) => <option key={id} value={id}>{name}, {what.toLowerCase()}</option>)}</Select>
      </label>
      <label><span className="mb-1.5 block text-xs font-semibold text-[#3a3a3e]">Branch</span>
        <Select value={ownerPicked ? '' : value.branchId} onChange={set('branchId')} disabled={ownerPicked || myRole !== 'owner'} className={`${box} disabled:bg-[#f5f5f6] disabled:text-[#8e8e95]`}>
          <option value="">All branches</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </Select>
      </label>
      <label className="sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-[#3a3a3e]">Station <span className="font-normal text-[#8e8e95]">(optional)</span></span>
        <input value={value.station} onChange={set('station')} maxLength={40} placeholder="Till 2, Tables 1 to 6, Grill" className={box} />
      </label>
    </div>
  );
}

export function TeamScreen({ team, signUpLink, error }) {
  const { myRole, branches = [], members = [] } = team;
  const { busy, act, toast } = useAct();
  const blank = { email: '', role: myRole === 'owner' ? 'manager' : 'waiter', branchId: team.myBranch ?? (branches.length === 1 ? branches[0].id : ''), station: '' };
  const [form, setForm] = useState(blank);
  const [formError, setFormError] = useState(null);
  const [edit, setEdit] = useState(null);
  const [sure, setSure] = useState(null);
  const [copied, setCopied] = useState(false);

  const add = async (e) => {
    e.preventDefault();
    setFormError(null);
    const r = await act('add', () => addMemberAction(form), null);
    if (r?.ok) { setForm(blank); setFormError({ ok: `${r.data.name} is ${r.data.isNew ? 'on the team' : 'updated'}, as ${ROLE_NAME[r.data.role]?.toLowerCase()}. The dashboard opens for them now.` }); }
    else if (r) setFormError({ error: r.error });
  };
  const [editError, setEditError] = useState(null);
  const open = (m) => { setEditError(null); setEdit({ userId: m.userId, email: m.email, name: m.name ?? '', phone: m.phone ?? '', role: m.role, branchId: m.branchId ?? '', station: m.station ?? '', was: m.name }); };
  const save = async (e) => {
    e.preventDefault();
    setEditError(null);
    const r = await act('edit', () => editMemberAction(edit), `${edit.name.trim()} is saved`);
    if (r?.ok) setEdit(null);
    else if (r) setEditError(r.error);
  };
  const remove = async (m) => { await act(`rm-${m.userId}`, () => removeMemberAction(m.userId), `${m.name} is off the team`); setSure(null); };
  const copy = async () => { try { await navigator.clipboard.writeText(signUpLink); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* clipboard blocked */ } };

  return (
    <div className="grid gap-5 px-5 py-5 lg:px-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section aria-labelledby="team-list" className="min-w-0 rounded-[12px] bg-white ring-1 ring-[#e6e6e9]">
        <div className="flex items-center justify-between gap-3 border-b border-[#e6e6e9] px-5 py-4">
          <h2 id="team-list" className="font-display text-xl text-[var(--color-base)]">Everyone on the team</h2>
          {team.sample ? <span className="rounded-full bg-[#f0f0f2] px-2.5 py-1 text-[11px] font-semibold text-[#5f5f66]">Sample mode, nothing is saved</span> : null}
        </div>
        {error ? <p role="alert" className="m-5 flex items-center gap-2 rounded-[8px] bg-[#fdecea] px-4 py-3 text-sm font-medium text-[#b82118]"><WarningCircle weight="fill" className="size-5" />{error}</p> : null}
        {!members.length && !error ? <p className="px-5 py-10 text-center text-sm text-[#5f5f66]">Nobody yet. Add your first person on the right.</p> : null}
        <ul className="divide-y divide-[#f0f0f2]">
          {members.map((m) => (
            <li key={m.userId} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--color-base)] text-sm font-semibold text-cream">{initials(m.name)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#1f1f1f]">{m.name}{m.isMe ? <span className="ml-2 text-xs font-normal text-[#8e8e95]">You</span> : null}</p>
                <p className="truncate text-xs text-[#5f5f66]">{m.email}{m.phone ? ` · ${m.phone}` : ''}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${ROLE_TONE[m.role] ?? ROLE_TONE.rider}`}>{ROLE_NAME[m.role] ?? m.role}</span>
              <span className="w-32 truncate text-xs text-[#5f5f66]" title={m.station ?? ''}>{m.role === 'owner' || !m.branch ? 'All branches' : m.branch}{m.station ? <span className="block text-[#8e8e95]">{m.station}</span> : null}</span>
              <span title={m.hasPin ? 'Has a staff PIN for the shared till' : 'No staff PIN yet'} className={`inline-flex items-center gap-1 text-xs ${m.hasPin ? 'text-[#1c7549]' : 'text-[#8e8e95]'}`}><LockKey weight={m.hasPin ? 'fill' : 'regular'} className="size-4" aria-hidden />{m.hasPin ? 'PIN' : 'No PIN'}</span>
              <span className="flex w-[148px] justify-end gap-1">
                {canTouch(myRole, m) ? (sure === m.userId ? (
                  <>
                    <button type="button" onClick={() => remove(m)} disabled={busy === `rm-${m.userId}`} className="rounded-[8px] bg-[#d92b20] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#b82118] disabled:opacity-60">{busy === `rm-${m.userId}` ? 'Removing…' : 'Remove'}</button>
                    <button type="button" onClick={() => setSure(null)} className="rounded-[8px] px-3 py-1.5 text-xs font-semibold text-[#3a3a3e] hover:bg-[#f0f0f2]">Keep</button>
                  </>
                ) : (
                  <>
                    <button type="button" onClick={() => open(m)} aria-label={`Edit ${m.name}`} title="Edit" className="grid size-8 place-items-center rounded-[8px] text-[#3a3a3e] hover:bg-[#f0f0f2]"><PencilSimple className="size-4" /></button>
                    <button type="button" onClick={() => setSure(m.userId)} aria-label={`Remove ${m.name}`} className="grid size-8 place-items-center rounded-[8px] text-[#b82118] hover:bg-[#fdecea]"><Trash className="size-4" /></button>
                  </>
                )) : null}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="space-y-5">
        <form onSubmit={add} aria-labelledby="add-title" className="rounded-[12px] bg-white p-5 ring-1 ring-[#e6e6e9]">
          <h2 id="add-title" className="flex items-center gap-2 font-display text-xl text-[var(--color-base)]"><UserPlus weight="fill" className="size-5" aria-hidden />Add someone</h2>
          <p className="mb-4 mt-1 text-sm text-[#5f5f66]">They need an account first. Type the email they signed up with.</p>
          <MemberFields myRole={myRole} branches={branches} value={form} onChange={setForm} />
          {formError?.error ? <p role="alert" className="mt-3 flex items-start gap-2 rounded-[8px] bg-[#fdecea] px-3 py-2.5 text-sm text-[#b82118]"><WarningCircle weight="fill" className="mt-0.5 size-4 shrink-0" />{formError.error}</p> : null}
          {formError?.ok ? <p role="status" className="mt-3 flex items-start gap-2 rounded-[8px] bg-[#e3f4eb] px-3 py-2.5 text-sm text-[#1c7549]"><CheckCircle weight="fill" className="mt-0.5 size-4 shrink-0" />{formError.ok}</p> : null}
          <button disabled={busy === 'add'} className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--color-base)] text-sm font-semibold text-cream hover:bg-raise disabled:opacity-60"><UserPlus className="size-4" />{busy === 'add' ? 'Adding…' : 'Add to the team'}</button>
        </form>

        <div className="rounded-[12px] bg-white p-5 ring-1 ring-[#e6e6e9]">
          <h3 className="text-sm font-semibold text-[#1f1f1f]">No account yet?</h3>
          <p className="mt-1 text-sm text-[#5f5f66]">Send them this link. They pick their role, make the account, then you add them here.</p>
          <div className="mt-3 flex gap-2">
            <input readOnly value={signUpLink} aria-label="Sign up link" onFocus={(e) => e.target.select()} className={`${box} bg-[#f5f5f6] text-xs`} />
            <button type="button" onClick={copy} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[8px] bg-gold px-3 text-sm font-semibold text-ink hover:bg-gold-light">{copied ? <CheckCircle className="size-4" /> : <Copy className="size-4" />}{copied ? 'Copied' : 'Copy'}</button>
          </div>
        </div>
      </div>

      {edit ? (
        <Modal onClose={() => setEdit(null)} label={`Edit ${edit.was}`}>
          <form onSubmit={save} className="rounded-[12px] bg-white p-6">
            <h2 className="font-display text-2xl text-[var(--color-base)]">Edit {edit.was}</h2>
            <p className="mb-4 mt-1 text-sm text-[#5f5f66]">The email is their sign-in, so it stays. A new role works the next time they open a page.</p>
            <MemberFields myRole={myRole} branches={branches} value={edit} onChange={setEdit} lockEmail person />
            {editError ? <p role="alert" className="mt-3 flex items-start gap-2 rounded-[8px] bg-[#fdecea] px-3 py-2.5 text-sm text-[#b82118]"><WarningCircle weight="fill" className="mt-0.5 size-4 shrink-0" />{editError}</p> : null}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEdit(null)} className="h-11 rounded-[8px] px-4 text-sm font-semibold text-[#3a3a3e] hover:bg-[#f0f0f2]">Cancel</button>
              <button disabled={busy === 'edit'} className="h-11 rounded-[8px] bg-[var(--color-base)] px-5 text-sm font-semibold text-cream hover:bg-raise disabled:opacity-60">{busy === 'edit' ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </Modal>
      ) : null}
      {toast}
    </div>
  );
}
