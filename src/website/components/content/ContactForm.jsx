'use client';
import { useActionState, useState } from 'react';
import { ChatText, Receipt as ReceiptIcon, User } from '@/global/components/icons';
import { PhoneField } from '@/website/components/ui/PhoneField';
import { Field, AreaField } from '@/website/components/ui/Field';
import { Chips } from '@/website/components/ui/Chips';
import { contactAction } from '@/website/actions/misc';

const TOPICS = [{ value: 'order', label: 'An order' }, { value: 'booking', label: 'A booking' }, { value: 'event', label: 'An event' }, { value: 'feedback', label: 'Feedback' }];

export function ContactForm({ branch, initialTopic = 'order', initialRef = '' }) {
  const [state, action, pending] = useActionState(contactAction, {});
  const [topic, setTopic] = useState(TOPICS.some((t) => t.value === initialTopic) ? initialTopic : 'order');
  const err = state.errors ?? {};
  return (
    <form action={action} noValidate className="rounded-[4px] border border-line bg-deep/70 p-5 sm:p-7">
      <input type="hidden" name="branch" value={branch} />
      <h2 className="font-display text-[1.625rem] text-cream">Write to us</h2>
      <p className="text-xs text-blush">Someone from the kitchen replies the same day.</p>
      <p className="mt-5 text-xs text-blush">What is it about?</p>
      <div className="mt-2"><Chips label="What is it about?" name="topic" value={topic} onChange={setTopic} options={TOPICS} /></div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Field id="c-name" name="name" label="Name" icon={<User className="size-5" />} placeholder="Your full name" autoComplete="name" defaultValue={state.values?.name} error={err.name} />
        <PhoneField id="c-phone" name="phone" error={err.phone} />
        {topic === 'order' || topic === 'booking' ? (
          <Field id="c-ref" name="ref" defaultValue={state.values?.ref ?? initialRef} label={topic === 'order' ? 'Order number' : 'Booking number'} icon={<ReceiptIcon className="size-5" />} placeholder={topic === 'order' ? 'A 1287' : '2041'} className="sm:col-span-2" />
        ) : null}
        <AreaField id="c-msg" name="message" label="Message" icon={<ChatText className="size-5" />} placeholder={topic === 'booking' ? 'Please cancel my table for tonight' : 'The naan was cold when it arrived'} maxLength={800} defaultValue={state.values?.message} error={err.message} className="sm:col-span-2" />
      </div>
      {state.message ? <p role="alert" className="mt-4 text-sm text-rose">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-gold mt-5 w-full">{pending ? 'Sending…' : 'Send message'}</button>
    </form>
  );
}
