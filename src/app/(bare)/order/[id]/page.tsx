import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle, Globe, Money } from '@phosphor-icons/react/ssr';
import { getOrder } from '@/lib/data/orders';
import { orderFromSlug, orderSlug, trackHref } from '@/lib/ids';
import { MomentHero } from '@/components/ui/MomentHero';
import { Receipt, ReceiptLines, ReceiptTotals, PaymentBox, PAYMENT_TEXT, CHANNEL_TEXT } from '@/components/ui/Receipt';
import { Steps } from '@/components/checkout/Steps';
import { ClearCart } from '@/components/order/ClearCart';

export const metadata: Metadata = { title: 'Order placed' };
export const dynamic = 'force-dynamic';

export default async function OrderPlaced({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string; p?: string; paid?: string }> }) {
  const sp = await searchParams;
  const order = await getOrder(orderFromSlug((await params).id), sp.p);
  if (!order || sp.p !== order.customer.phone.replace(/\D/g, '').slice(-4)) notFound();
  const fresh = sp.new === '1';
  const needsPay = (order.payment === 'card' || order.payment === 'wallet') && order.paymentStatus !== 'paid';
  const lead = needsPay ? 'Your order is saved. Finish the payment and it goes straight to the kitchen.'
    : order.service === 'delivery' ? 'Your order went straight to the kitchen. We send a message when the rider leaves.'
    : order.service === 'pickup' ? 'Your order went straight to the kitchen. We send a message when it is ready at the counter.'
    : 'Your order went straight to the kitchen. A waiter brings it to your table.';
  return (
    <MomentHero image="/images/pages/placed.jpg" card={
      <Receipt>
        <div className="flex flex-col items-center text-center">
          <CheckCircle weight="fill" className="size-9 text-green-dark" />
          <h2 className="mt-2 font-display text-[1.75rem]">Order {order.number} is in</h2>
          <p className="text-sm text-sub">{order.etaText}</p>
        </div>
        <div className="receipt-rule my-4" />
        <ReceiptLines lines={order.lines} />
        <div className="receipt-rule my-4" />
        <ReceiptTotals t={order.totals} code={order.code} />
        <div className="mt-4"><PaymentBox payment={order.payment} total={order.totals.total} channel={order.channel} status={order.paymentStatus} /></div>
        {needsPay ? <Link href={`/pay/${orderSlug(order.number)}?p=${sp.p}`} className="btn btn-maroon mt-5 w-full">Finish the payment</Link> : null}
        <Link href={trackHref(order)} className={`btn mt-3 w-full ${needsPay ? 'border border-ink text-ink' : 'btn-maroon'}`}>Track my order</Link>
      </Receipt>
    }>
      {fresh ? <ClearCart /> : null}
      <Steps at={3} />
      <h1 className="mt-8 font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">{needsPay ? <>Almost<span className="block italic text-gold-light">there</span></> : <>The fire<span className="block italic text-gold-light">is on</span></>}</h1>
      <p className="mt-5 leading-7 text-blush">{lead}</p>
      <ul className="mt-6 flex flex-wrap gap-2 text-xs">
        <li className="inline-flex items-center gap-1.5 rounded-[2px] border border-line bg-base/60 px-2.5 py-1.5"><Money className="size-4 text-gold" />{order.paymentStatus === 'paid' ? 'Paid online' : needsPay ? 'Waiting for payment' : PAYMENT_TEXT[order.payment].title}</li>
        <li className="inline-flex items-center gap-1.5 rounded-[2px] border border-line bg-base/60 px-2.5 py-1.5"><Globe className="size-4 text-gold" />Ordered on {CHANNEL_TEXT[order.channel].split(',')[0].toLowerCase()}</li>
      </ul>
    </MomentHero>
  );
}
