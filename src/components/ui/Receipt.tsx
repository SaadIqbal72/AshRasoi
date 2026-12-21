import type { ReactNode } from 'react';
import { rupees } from '@/lib/format';
import type { CartLine, OrderTotals, PaymentKind, Channel } from '@/types/domain';

export const PAYMENT_TEXT: Record<PaymentKind, { title: string; text: (total: number) => string }> = {
  cod: { title: 'Cash on delivery (COD)', text: (t) => `Pay ${rupees(t)} to the rider at the door` },
  card: { title: 'Pay online by card', text: () => 'We send a secure payment link to your phone' },
  wallet: { title: 'Pay by JazzCash or Easypaisa', text: () => 'Approve the payment on your phone' },
  pay_at_table: { title: 'Pay at the table', text: (t) => `Pay ${rupees(t)} after your meal` },
};
export const CHANNEL_TEXT: Record<Channel, string> = {
  website: 'Website, ashrasoi.pk', mobile_app: 'Mobile app', chat_bell: 'Chat with Bell', whatsapp: 'WhatsApp', phone: 'Phone call', qr_table: 'QR code at the table',
};

/** Cream paper card with a torn bottom edge. */
export function Receipt({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`receipt rounded-t-[2px] px-5 pb-6 pt-5 sm:px-6 ${className}`}>{children}</div>;
}

export function ReceiptLines({ lines }: { lines: CartLine[] }) {
  return (
    <ul className="space-y-3">
      {lines.map((l) => (
        <li key={l.key} className="flex gap-3 text-sm">
          <span className="w-4 font-semibold">{l.quantity}</span>
          <span className="min-w-0 flex-1"><span className="block font-semibold">{l.name}</span>{l.options ? <span className="block text-xs text-sub">{l.options}</span> : null}</span>
          <span className="font-semibold">{rupees(l.unitPrice * l.quantity)}</span>
        </li>
      ))}
    </ul>
  );
}

export function ReceiptTotals({ t, code }: { t: OrderTotals; code?: string }) {
  const row = (a: string, b: string, cls = '') => <div className={`flex justify-between text-xs text-sub ${cls}`}><span>{a}</span><span>{b}</span></div>;
  return (
    <div className="space-y-1.5">
      {row('Dishes', rupees(t.dishes))}
      {t.discount ? row(`Code ${code ?? ''}`.trim(), `- ${rupees(t.discount)}`, '!text-green-dark') : null}
      {t.delivery ? row('Delivery', rupees(t.delivery)) : null}
      {row('Tax, 16%', rupees(t.tax))}
      <div className="flex items-baseline justify-between pt-3"><span className="font-display text-xl">Total</span><span className="text-lg font-bold">{rupees(t.total)}</span></div>
    </div>
  );
}

export function PaymentBox({ payment, total, channel, status }: { payment: PaymentKind; total: number; channel: Channel; status?: 'unpaid' | 'pending' | 'paid' | 'failed' }) {
  const online = payment === 'card' || payment === 'wallet';
  const p = online && status === 'paid' ? { title: payment === 'card' ? 'Paid online, card' : 'Paid online, JazzCash or Easypaisa', text: () => 'Paid, nothing to pay at the door' }
    : online && status === 'failed' ? { title: 'Payment did not go through', text: () => 'No money was taken. Pay again or pay with cash' }
    : online ? { title: 'Waiting for online payment', text: (t: number) => `Pay ${rupees(t)} to send the order to the kitchen` } : PAYMENT_TEXT[payment];
  return (
    <div className="rounded-[2px] bg-paper p-3 text-xs">
      <p className="font-semibold">{p.title}</p>
      <p className="text-sub">{p.text(total)}</p>
      <div className="mt-2 flex justify-between border-t border-edge pt-2"><span className="text-sub">Ordered on</span><span className="font-semibold">{CHANNEL_TEXT[channel]}</span></div>
    </div>
  );
}
