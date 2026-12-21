'use server';
import { redirect } from 'next/navigation';
import { getOrder, normaliseOrderNumber } from '@/lib/data/orders';
import { cleanPhone } from '@/lib/validate';
import { orderSlug } from '@/lib/ids';

export async function findOrderAction(_: { message?: string }, form: FormData): Promise<{ message?: string }> {
  const number = normaliseOrderNumber(String(form.get('number') ?? ''));
  const phone = cleanPhone(String(form.get('phone') ?? ''));
  if (!number) return { message: 'Add your order number. It looks like A 1287.' };
  const order = await getOrder(number, phone.slice(-4));
  // The phone must match, so nobody can look up someone else's order by guessing numbers.
  if (!order || cleanPhone(order.customer.phone) !== phone) return { message: 'We could not find that order with this phone number. Check both and try again.' };
  redirect(`/track/${orderSlug(order.number)}?p=${phone.slice(-4)}`);
}
