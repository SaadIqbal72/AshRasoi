'use client';
import { useActionState } from 'react';
import { Receipt as ReceiptIcon } from '@/global/components/icons';
import { PhoneField } from '@/website/components/ui/PhoneField';
import { Field } from '@/website/components/ui/Field';
import { findOrderAction } from '@/website/actions/track';

export function TrackForm() {
  const [state, action, pending] = useActionState(findOrderAction, {});
  return (
    <form action={action} className="space-y-3">
      <Field id="number" name="number" label="Order number" icon={<ReceiptIcon className="size-5" />} placeholder="A 1287" required />
      <PhoneField id="phone" name="phone" label="Phone used for the order" required />
      {state.message ? <p role="alert" className="text-sm text-rose">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-gold w-full">{pending ? 'Looking…' : 'Track my order'}</button>
    </form>
  );
}
