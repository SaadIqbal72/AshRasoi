'use server';
import { redirect } from 'next/navigation';
import { phoneError, formatPhone } from '@/website/lib/validate';

/** Waiting list for a full time slot. Saved to Supabase in the database step. */
export async function joinWaitlistAction(_, f) {
  const phone = String(f.get('phone') ?? '');
  const err = phoneError(phone);
  if (err) return { message: err, values: { phone } };
  const time = String(f.get('time') ?? '');
  const { saveMessage } = await import('@/website/lib/data/messages');
  try { await saveMessage({ kind: 'waitlist', name: '', phone: formatPhone(phone), message: `Waiting list for ${time}` }); }
  catch (e) { return { message: e instanceof Error && /messages already/.test(e.message) ? e.message : 'We could not add you. Please try again.' }; }
  redirect(`/contact/sent?kind=waitlist&phone=${encodeURIComponent(formatPhone(phone))}`);
}

/** Event enquiry from the Events page. */
export async function eventEnquiryAction(_, f) {
  const v = (k) => String(f.get(k) ?? '').trim();
  const { nameError } = await import('@/website/lib/validate');
  const errors = {};
  const n = nameError(v('name')); if (n) errors.name = n;
  const p = phoneError(v('phone')); if (p) errors.phone = p;
  if (!v('date')) errors.date = 'Pick a date, even a rough one.';
  const values = { name: v('name'), phone: v('phone'), date: v('date'), guests: v('guests'), message: v('message') };
  if (Object.keys(errors).length) return { errors, values };
  const { saveMessage } = await import('@/website/lib/data/messages');
  try { await saveMessage({ kind: 'event', name: v('name'), phone: formatPhone(v('phone')), message: v('message'), extra: { type: v('type'), branch: v('branch'), date: v('date'), guests: v('guests') } }); }
  catch (e) { return { message: e instanceof Error && /messages already/.test(e.message) ? e.message : 'We could not send it. Please try again, or call 042 555 0164.', values }; }
  redirect(`/contact/sent?kind=event&phone=${encodeURIComponent(formatPhone(v('phone')))}`);
}

/** Message from the Contact page. */
export async function contactAction(_, f) {
  const v = (k) => String(f.get(k) ?? '').trim();
  const { nameError } = await import('@/website/lib/validate');
  const errors = {};
  const n = nameError(v('name')); if (n) errors.name = n;
  const p = phoneError(v('phone')); if (p) errors.phone = p;
  if (v('message').length < 3) errors.message = 'Write a few words so we know how to help.';
  const values = { name: v('name'), phone: v('phone'), ref: v('ref'), message: v('message') };
  if (Object.keys(errors).length) return { errors, values };
  const kind = (['order', 'booking', 'event', 'feedback'].includes(v('topic')) ? v('topic') : 'feedback');
  const { saveMessage } = await import('@/website/lib/data/messages');
  try { await saveMessage({ kind, name: v('name'), phone: formatPhone(v('phone')), message: v('message'), orderNumber: v('ref') || undefined, extra: { branch: v('branch') } }); }
  catch (e) { return { message: e instanceof Error && /messages already/.test(e.message) ? e.message : 'We could not send it. Please try again, or call 042 555 0164.', values }; }
  redirect(`/contact/sent?kind=${kind}&phone=${encodeURIComponent(formatPhone(v('phone')))}`);
}
