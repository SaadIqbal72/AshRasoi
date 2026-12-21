'use client';
import { useActionState, useEffect, useState } from 'react';
import { Envelope, NotePencil, Phone, User } from '@phosphor-icons/react';
import { PhoneField } from '@/components/ui/PhoneField';
import { Field, AreaField } from '@/components/ui/Field';
import { Chips } from '@/components/ui/Chips';
import { bookTableAction } from '@/app/actions/booking';

const DAYS = [{ value: 'Just dinner', label: 'Just dinner' }, { value: 'Birthday', label: 'Birthday' }, { value: 'Anniversary', label: 'Anniversary' }, { value: 'Work', label: 'Work' }];

/** Countdown shown at the top: how long we keep the table while the guest types. */
export function HoldTimer({ seconds = 300 }: { seconds?: number }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => { const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(t); }, []);
  return (
    <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-cream" aria-live="off">
      <span className="size-2 rounded-full bg-live" />{left ? `Held for ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'The hold ended, confirm now to keep it'}
    </p>
  );
}

export function BookingForm({ table, guests, time, guest }: { table: number; guests: number; time: string; guest?: { name: string; phone: string; email: string } }) {
  const [state, action, pending] = useActionState(bookTableAction, {});
  const [day, setDay] = useState('Just dinner');
  const err = state.errors ?? {};
  return (
    <form action={action} noValidate className="space-y-6">
      <input type="hidden" name="table" value={table} /><input type="hidden" name="guests" value={guests} /><input type="hidden" name="time" value={time} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="name" name="name" defaultValue={guest?.name} label="Name" icon={<User className="size-5" />} autoComplete="name" placeholder="Your full name" error={err.name} />
        <PhoneField id="phone" name="phone" defaultValue={guest?.phone} error={err.phone} />
        <Field id="email" name="email" defaultValue={guest?.email} label="Email" icon={<Envelope className="size-5" />} type="email" autoComplete="email" placeholder="you@example.com" error={err.email} className="sm:col-span-2" />
      </div>
      <div>
        <h2 className="font-display text-xl text-cream">Is it a special day?</h2>
        <div className="mt-3"><Chips label="Is it a special day?" name="occasion" value={day} onChange={setDay} options={DAYS} /></div>
      </div>
      <AreaField id="note" name="note" label="Anything we should know?" icon={<NotePencil className="size-5" />} maxLength={300} placeholder="One high chair, and a candle with the dessert" />
      {state.message ? <p role="alert" className="text-sm text-rose">{state.message}</p> : null}
      <div>
        <button disabled={pending} className="btn btn-gold w-full disabled:opacity-60">{pending ? 'Booking…' : 'Confirm reservation'}</button>
        <p className="mt-3 text-center text-xs text-mute">No payment now. We hold the table for 15 minutes after {time}.</p>
      </div>
    </form>
  );
}
