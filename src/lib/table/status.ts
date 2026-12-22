import type { TOrder, TStatus, TVisit } from './types';

export const FLOW: TStatus[] = ['new', 'accepted', 'cooking', 'ready', 'served'];
export const STEP_NAMES: Record<TStatus, string> = { new: 'Order sent', accepted: 'Accepted', cooking: 'Cooking', ready: 'On its way', served: 'Served', cancelled: 'Cancelled' };

export const clock = (t: string | number) => new Date(t).toLocaleTimeString('en-PK', { hour: 'numeric', minute: '2-digit' });

/** The order the guest cares about now: the newest one still on its way, else the last one. */
export const currentOrder = (v: TVisit): TOrder | undefined => v.orders.find((o) => !['served', 'cancelled'].includes(o.status)) ?? v.orders[0];

/** Minutes left. The clock starts when staff accept the order. */
export function minutesLeft(o: TOrder, now: number) {
  const due = new Date(o.events.accepted ?? o.events.cooking ?? o.placedAt).getTime() + o.minutes * 60_000;
  return { left: Math.min(o.minutes, Math.ceil((due - now) / 60_000)), due };
}

export function headline(o: TOrder, now: number): { big: string; unit?: string; line: string } {
  const { left, due } = minutesLeft(o, now);
  if (o.status === 'new') return { big: 'Sent', line: `About ${o.minutes} min once our staff accept it` };
  if (o.status === 'ready') return { big: 'Coming', line: 'Your waiter is bringing it now' };
  if (o.status === 'served') return { big: 'Enjoy', line: 'Everything is on your table' };
  if (o.status === 'cancelled') return { big: 'Stopped', line: 'Please ask your waiter, or order something else' };
  return left > 0 ? { big: String(left), unit: left === 1 ? 'min left' : 'min left', line: `At your table around ${clock(due)}` } : { big: 'Any minute', line: 'It is taking a little longer than planned' };
}
