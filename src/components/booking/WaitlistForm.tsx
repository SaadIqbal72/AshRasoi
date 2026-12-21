'use client';
import { useActionState } from 'react';
import { Phone } from '@phosphor-icons/react';
import { Field } from '@/components/ui/Field';
import { joinWaitlistAction } from '@/app/actions/misc';

export function WaitlistForm({ time }: { time: string }) {
  const [state, action, pending] = useActionState(joinWaitlistAction, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="time" value={time} />
      <Field id="wait-phone" name="phone" tone="paper" label="Tell me when a table opens" icon={<Phone className="size-5" />} inputMode="tel" placeholder="0300 555 0164" error={state.message} />
      <button disabled={pending} className="btn btn-ink w-full">{pending ? 'Joining…' : 'Join the waiting list'}</button>
    </form>
  );
}
