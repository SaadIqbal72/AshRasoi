'use server';
import { redirect } from 'next/navigation';
import { placeOrder, type OrderInput } from '@/lib/data/orders';
import { getChrome } from '@/lib/data';
import { trackHref } from '@/lib/ids';
import { emailError, formatPhone, nameError, phoneError } from '@/lib/validate';

export type CheckoutState = { errors?: Record<string, string>; message?: string };

export async function placeOrderAction(input: OrderInput): Promise<CheckoutState> {
  const { getGuest } = await import('@/lib/auth/session');
  const guest = await getGuest();
  if (!guest) return { message: 'Please sign in to place your order. Your dishes stay in the order.' };
  const errors: Record<string, string> = {};
  const n = nameError(input.name); if (n) errors.name = n;
  const p = phoneError(input.phone); if (p) errors.phone = p;
  const e = emailError(input.email ?? ''); if (e) errors.email = e;
  if (input.service === 'delivery' && (input.address?.trim().length ?? 0) < 8) errors.address = input.address?.trim() ? 'Add the full address: house, street and area.' : 'Pick an address or add a new one.';
  if (input.service === 'dine_in' && !(input.table && input.table >= 1 && input.table <= 50)) errors.table = 'Add your table number, from 1 to 50. It is on the card on your table.';
  if (input.service !== 'dine_in' && input.payment === 'pay_at_table') errors.payment = 'Pick how you will pay.';
  if (input.service === 'dine_in' && input.payment === 'cod') errors.payment = 'Pick how you will pay at the table.';
  if (!input.lines.length) return { message: 'Your order is empty. Add a dish from the menu first.' };
  if (Object.keys(errors).length) return { errors, message: 'Some details need a fix. They are marked in red.' };

  let href: string;
  try {
    const { branchName, branches } = await getChrome();
    if (input.saveAddressAs && input.service === 'delivery' && input.address) {
      const { saveAddress } = await import('@/lib/data/orders');
      await saveAddress(guest.email, input.saveAddressAs, input.address.trim()).catch(() => null);
    }
    const pickupFrom = input.service === 'pickup' ? branches.find((b) => b.slug === input.branch) : undefined;
    const order = await placeOrder({ ...input, phone: formatPhone(input.phone), name: input.name.trim(), branch: pickupFrom?.slug }, pickupFrom ? `Ash Rasoi, ${pickupFrom.name}` : branchName);
    if (input.dropoff && input.service === 'delivery') {
      const { setDropoff } = await import('@/lib/data/tracking');
      await setDropoff(order.number, order.customer.phone.replace(/\D/g, '').slice(-4), input.dropoff).catch(() => null);
    }
    const online = order.payment === 'card' || order.payment === 'wallet';
    href = online ? trackHref(order).replace('/track/', '/pay/') : trackHref(order).replace('/track/', '/order/') + '&new=1';
  } catch (err) {
    return { message: err instanceof Error ? err.message : 'We could not place the order. Please try again.' };
  }
  redirect(href);
}
