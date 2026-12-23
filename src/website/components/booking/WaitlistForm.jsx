'use client';
import { useActionState } from 'react';
import { PhoneField } from '@/website/components/ui/PhoneField';
import { joinWaitlistAction } from '@/website/actions/misc';

export function WaitlistForm({ time }) {
  const [state, action, pending] = useActionState(joinWaitlistAction, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="time" value={time} />
      <PhoneField id="wait-phone" name="phone" tone="paper" label="Tell me when a table opens" error={state.message} />
      <button disabled={pending} className="btn btn-ink w-full">{pending ? 'Joining…' : 'Join the waiting list'}</button>
    </form>
  );
}
