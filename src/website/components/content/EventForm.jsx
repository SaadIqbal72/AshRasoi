'use client';
import { useActionState } from 'react';
import { Briefcase, Cake, Heart, MapPin, Truck, Wine, CalendarBlank, Confetti, NotePencil, PaperPlaneTilt, Storefront, User, Users } from '@/global/components/icons';
import { PhoneField } from '@/website/components/ui/PhoneField';
import { Field, AreaField } from '@/website/components/ui/Field';
import { Dropdown } from '@/website/components/ui/Dropdown';
import { DateField } from '@/website/components/ui/DateField';
import { eventEnquiryAction } from '@/website/actions/misc';

export function EventForm({ branches }) {
  const [state, action, pending] = useActionState(eventEnquiryAction, {});
  const err = state.errors ?? {};
  return (
    <form action={action} noValidate className="rounded-[4px] border border-line bg-deep/70 p-5 sm:p-6">
      <h2 className="font-display text-[1.625rem] text-cream">Tell us the plan</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field id="ev-name" name="name" label="Name" icon={<User className="size-5" />} placeholder="Your full name" autoComplete="name" defaultValue={state.values?.name} error={err.name} />
        <PhoneField id="ev-phone" name="phone" error={err.phone} />
        <Dropdown id="ev-type" name="type" label="Kind of event" icon={<Confetti className="size-5" />} defaultValue="Birthday" options={[
          { value: 'Birthday', label: 'Birthday', note: '10 to 60 guests, on the terrace', icon: <Cake className="size-4" /> },
          { value: 'Wedding', label: 'Wedding', note: 'The whole hall, up to 180 guests', icon: <Heart className="size-4" /> },
          { value: 'Private dinner', label: 'Private dinner', note: 'One long table, 12 to 40 guests', icon: <Wine className="size-4" /> },
          { value: 'Company lunch', label: 'Company lunch', note: 'Set menu and one bill, 20 to 90', icon: <Briefcase className="size-4" /> },
          { value: 'Catering at your place', label: 'Catering at your place', note: 'Our grill comes to you, from 30', icon: <Truck className="size-4" /> },
        ]} />
        <Dropdown id="ev-branch" name="branch" label="Kitchen" icon={<Storefront className="size-5" />} defaultValue={branches[0]?.name}
          options={branches.map((b) => ({ value: b.name, label: b.name, note: b.address, icon: <MapPin className="size-4" /> }))} />
        <DateField id="ev-date" name="date" label="Date" icon={<CalendarBlank className="size-5" />} error={err.date} minDays={1} hint="Events need at least a day to plan." />
        <Field id="ev-guests" name="guests" type="number" min={10} max={400} label="Guests" icon={<Users className="size-5" />} placeholder="About 40" inputMode="numeric" defaultValue={state.values?.guests} />
        <AreaField id="ev-msg" name="message" label="What do you have in mind?" icon={<NotePencil className="size-5" />} placeholder="Food, music, cake, anything" maxLength={600} defaultValue={state.values?.message} className="sm:col-span-2" />
      </div>
      {state.message ? <p role="alert" className="mt-4 text-sm text-rose">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-gold mt-5 w-full"><PaperPlaneTilt className="size-4" />{pending ? 'Sending…' : 'Send the enquiry'}</button>
      <p className="mt-3 text-center text-xs text-mute">We call you back the same day, between 1:00 PM and 9:00 PM.</p>
    </form>
  );
}
