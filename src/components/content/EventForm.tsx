'use client';
import { useActionState } from 'react';
import { CalendarBlank, Confetti, NotePencil, Phone, Storefront, User, Users } from '@phosphor-icons/react';
import { Field, AreaField, SelectField } from '@/components/ui/Field';
import { eventEnquiryAction } from '@/app/actions/misc';

export function EventForm({ branches }: { branches: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(eventEnquiryAction, {});
  const err = state.errors ?? {};
  return (
    <form action={action} noValidate className="rounded-[4px] border border-line bg-deep/70 p-5 sm:p-6">
      <h2 className="font-display text-[1.625rem] text-cream">Tell us the plan</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field id="ev-name" name="name" label="Name" icon={<User className="size-5" />} placeholder="Your full name" autoComplete="name" error={err.name} />
        <Field id="ev-phone" name="phone" label="Phone" icon={<Phone className="size-5" />} placeholder="03XX XXX XXXX" inputMode="tel" autoComplete="tel" error={err.phone} />
        <SelectField id="ev-type" name="type" label="Kind of event" icon={<Confetti className="size-5" />} defaultValue="Birthday">
          {['Birthday', 'Wedding', 'Private dinner', 'Company lunch', 'Catering at your place'].map((o) => <option key={o}>{o}</option>)}
        </SelectField>
        <SelectField id="ev-branch" name="branch" label="Kitchen" icon={<Storefront className="size-5" />} defaultValue={branches[0]?.name}>
          {branches.map((b) => <option key={b.slug}>{b.name}</option>)}
        </SelectField>
        <Field id="ev-date" name="date" type="date" label="Date" icon={<CalendarBlank className="size-5" />} error={err.date} className="[&_input]:[color-scheme:dark]" />
        <Field id="ev-guests" name="guests" type="number" min={10} max={400} label="Guests" icon={<Users className="size-5" />} placeholder="About 40" inputMode="numeric" />
        <AreaField id="ev-msg" name="message" label="What do you have in mind?" icon={<NotePencil className="size-5" />} placeholder="Food, music, cake, anything" maxLength={600} className="sm:col-span-2" />
      </div>
      {state.message ? <p role="alert" className="mt-4 text-sm text-rose">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-gold mt-5 w-full">{pending ? 'Sending…' : 'Send the enquiry'}</button>
      <p className="mt-3 text-center text-xs text-mute">We call you back the same day, between 1:00 PM and 9:00 PM.</p>
    </form>
  );
}
