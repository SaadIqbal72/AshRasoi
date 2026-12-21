'use server';
import { redirect } from 'next/navigation';
import { placeOrder, type OrderInput } from '@/lib/data/orders';
import { getChrome } from '@/lib/data';
import { trackHref } from '@/lib/ids';
import { emailError, formatPhone, nameError, phoneError } from '@/lib/validate';

export type CheckoutState = { errors?: Record<string, string>; message?: string };

export async function placeOrderAction(input: OrderInput): Promise<CheckoutState> {
  const errors: Record<string, string> = {};
  const n = nameError(input.name); if (n) errors.name = n;
  const p = phoneError(input.phone); if (p) errors.phone = p;
  const e = emailError(input.email ?? ''); if (e) errors.email = e;
  if (input.service === 'delivery' && !input.address?.trim()) errors.address = 'Pick an address or add a new one.';
  if (!input.lines.length) return { message: 'Your order is empty. Add a dish from the menu first.' };
  if (Object.keys(errors).length) return { errors, message: 'Some details need a fix. They are marked in red.' };

  let href: string;
  try {
    const { branchName } = await getChrome();
    const order = await placeOrder({ ...input, phone: formatPhone(input.phone), name: input.name.trim() }, branchName);
    href = trackHref(order).replace('/track/', '/order/') + '&new=1';
  } catch (err) {
    return { message: err instanceof Error ? err.message : 'We could not place the order. Please try again.' };
  }
  redirect(href);
}
