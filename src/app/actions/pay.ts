'use server';
import { redirect } from 'next/navigation';
import { finishTestPayment, startPayment, switchToCash } from '@/lib/data/orders';
import { orderFromSlug } from '@/lib/ids';

const back = (slug: string, pin: string, extra = '') => `/pay/${slug}?p=${pin}${extra}`;

/**
 * Test payments: the guest picks "Pay" (or tries a failed payment) and no money moves.
 * When a payment company is connected, this action sends the guest to its page instead,
 * and the company's webhook marks the order paid.
 */
export async function payAction(f: FormData) {
  const slug = String(f.get('order') ?? ''), pin = String(f.get('p') ?? ''), outcome = String(f.get('outcome') ?? 'paid');
  let status: string;
  try {
    const p = await startPayment(orderFromSlug(slug), pin);
    status = await finishTestPayment(p.paymentId, outcome === 'paid');
  } catch (e) {
    const m = e instanceof Error ? e.message : '';
    if (/already paid/.test(m)) redirect(`/order/${slug}?p=${pin}`);
    redirect(back(slug, pin, '&result=error'));
  }
  if (status === 'paid') redirect(`/order/${slug}?p=${pin}&new=1&paid=1`);
  redirect(back(slug, pin, '&result=failed'));
}

export async function payCashAction(f: FormData) {
  const slug = String(f.get('order') ?? ''), pin = String(f.get('p') ?? '');
  try { await switchToCash(orderFromSlug(slug), pin); } catch { redirect(back(slug, pin, '&result=error')); }
  redirect(`/order/${slug}?p=${pin}&new=1`);
}
