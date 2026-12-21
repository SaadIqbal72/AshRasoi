'use client';
import { useActionState } from 'react';
import { Phone, Receipt as ReceiptIcon } from '@phosphor-icons/react';
import { Field } from '@/components/ui/Field';
import { findOrderAction } from '@/app/actions/track';

export function TrackForm() {
  const [state, action, pending] = useActionState(findOrderAction, {});
  return (
    <form action={action} className="space-y-3">
      <Field id="number" name="number" label="Order number" icon={<ReceiptIcon className="size-5" />} placeholder="A 1287" required />
      <Field id="phone" name="phone" label="Phone used for the order" icon={<Phone className="size-5" />} placeholder="0300 555 0164" inputMode="tel" required />
      {state.message ? <p role="alert" className="text-sm text-rose">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-gold w-full">{pending ? 'Looking…' : 'Track my order'}</button>
    </form>
  );
}
