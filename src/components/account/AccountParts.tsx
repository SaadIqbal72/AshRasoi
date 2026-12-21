'use client';
import { useActionState, useState } from 'react';
import { Briefcase, Envelope, House, Phone, Plus, User } from '@phosphor-icons/react';
import { Field } from '@/components/ui/Field';
import { RadioCard } from '@/components/ui/Chips';
import { addAddressAction, saveProfileAction } from '@/app/actions/auth';
import type { Address } from '@/types/domain';

export function Addresses({ initial }: { initial: Address[] }) {
  const [list, setList] = useState(initial);
  const [main, setMain] = useState(initial[0]?.id);
  const [adding, setAdding] = useState(false);
  const [line, setLine] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const save = async () => {
    const r = await addAddressAction('Other', line);
    if (!r.id) { setMsg(r.message ?? 'Please try again.'); return; }
    setList([...list, { id: r.id, label: 'Other', line: line.trim(), icon: 'home' }]); setMain(r.id); setLine(''); setAdding(false); setMsg(null);
  };
  return (
    <div>
      <div role="radiogroup" aria-label="Main address" className="grid gap-3 sm:grid-cols-2">
        {list.map((a) => { const I = a.icon === 'office' ? Briefcase : House; return <RadioCard key={a.id} checked={main === a.id} onSelect={() => setMain(a.id)} icon={<I className="size-5" />} title={a.label} text={a.line} />; })}
      </div>
      {adding ? (
        <div className="mt-3 flex gap-2">
          <Field id="new-address" label="New address" icon={<House className="size-5" />} value={line} onChange={(e) => setLine(e.target.value)} placeholder="House, street, area" className="flex-1" />
          <button type="button" onClick={save} className="btn btn-gold h-auto">Save</button>
        </div>
      ) : null}
      {msg ? <p className="mt-2 text-xs text-rose">{msg}</p> : null}
      {adding ? null : <button type="button" onClick={() => setAdding(true)} className="link-caps mt-4"><Plus className="size-4" />Add an address</button>}
    </div>
  );
}

export function ProfileForm({ guest }: { guest: { name: string; phone: string; email: string } }) {
  const [state, action, pending] = useActionState(saveProfileAction, {});
  const err = state.errors ?? {};
  return (
    <form action={action} noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="p-name" name="name" defaultValue={guest.name} label="Name" icon={<User className="size-5" />} autoComplete="name" error={err.name} />
        <Field id="p-phone" name="phone" defaultValue={guest.phone} label="Phone" icon={<Phone className="size-5" />} autoComplete="tel" error={err.phone} />
        <Field id="p-email" name="email" defaultValue={guest.email} label="Email" icon={<Envelope className="size-5" />} autoComplete="email" readOnly className="sm:col-span-2" hint="To change your email, write to us." />
      </div>
      {state.message ? <p role="status" className="mt-3 text-sm text-gold-light">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-gold mt-5">{pending ? 'Saving…' : 'Save changes'}</button>
    </form>
  );
}
