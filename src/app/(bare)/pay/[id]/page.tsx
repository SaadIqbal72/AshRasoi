import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { CreditCard, DeviceMobile, Flask, LockSimple, WarningCircle } from '@phosphor-icons/react/ssr';
import { getOrder } from '@/lib/data/orders';
import { orderFromSlug } from '@/lib/ids';
import { MomentHero } from '@/components/ui/MomentHero';
import { Receipt, ReceiptLines, ReceiptTotals } from '@/components/ui/Receipt';
import { ReceiptHead } from '@/components/ui/ReceiptHead';
import { Steps } from '@/components/checkout/Steps';
import { ClearCart } from '@/components/order/ClearCart';
import { payAction, payCashAction } from '@/app/actions/pay';
import { rupees } from '@/lib/format';

export const metadata: Metadata = { title: 'Pay for your order' };
export const dynamic = 'force-dynamic';

export default async function PayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string; result?: string }> }) {
  const slug = (await params).id, sp = await searchParams, pin = sp.p ?? '';
  const order = await getOrder(orderFromSlug(slug), pin);
  if (!order || pin !== order.customer.phone.replace(/\D/g, '').slice(-4)) notFound();
  if (order.payment !== 'card' && order.payment !== 'wallet') redirect(`/order/${slug}?p=${pin}`);
  if (order.paymentStatus === 'paid') redirect(`/order/${slug}?p=${pin}`);
  const card = order.payment === 'card';
  const cashLabel = order.service === 'dine_in' ? 'Pay at the table instead' : 'Pay cash on delivery instead';
  return (
    <MomentHero image="/images/pages/placed.jpg" card={
      <Receipt>
        <ReceiptHead left={order.branchName} right={`Order ${order.number}`} />
        {sp.result === 'failed' || sp.result === 'error' ? (
          <p role="alert" className="mb-4 flex gap-2 rounded-[2px] bg-[#f9dcd6] p-3 text-sm text-live"><WarningCircle weight="fill" className="mt-0.5 size-4 shrink-0" />
            {sp.result === 'failed' ? 'The payment did not go through and no money was taken. Try again, or pay another way.' : 'Something went wrong. No money was taken. Please try again.'}</p>
        ) : null}
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-paper">{card ? <CreditCard className="size-5" /> : <DeviceMobile className="size-5" />}</span>
          <div className="flex-1"><p className="font-semibold">{card ? 'Card, Visa or Mastercard' : 'JazzCash or Easypaisa'}</p><p className="text-xs text-sub">You pay {rupees(order.totals.total)}</p></div>
        </div>
        <div className="receipt-rule my-4" />
        <ReceiptLines lines={order.lines} />
        <div className="receipt-rule my-4" />
        <ReceiptTotals t={order.totals} code={order.code} />
        <div className="mt-4 flex gap-2.5 rounded-[2px] border border-dashed border-gold bg-[#fbf1d6] p-3 text-xs">
          <Flask weight="fill" className="mt-0.5 size-4 shrink-0 text-[#8a6d12]" />
          <p><span className="font-semibold">Test payment.</span> No money moves. A payment company (for example Safepay, PayFast or JazzCash) connects here before the site goes live.</p>
        </div>
        <form action={payAction} className="mt-5">
          <input type="hidden" name="order" value={slug} /><input type="hidden" name="p" value={pin} />
          <button name="outcome" value="paid" className="btn btn-maroon h-[54px] w-full"><LockSimple className="size-4" />Pay {rupees(order.totals.total)}</button>
          <button name="outcome" value="failed" className="mt-2 w-full py-2 text-center text-xs text-sub underline hover:text-ink">Try a failed payment (test)</button>
        </form>
        <form action={payCashAction}>
          <input type="hidden" name="order" value={slug} /><input type="hidden" name="p" value={pin} />
          <button className="btn mt-1 w-full border border-ink text-ink hover:bg-paper">{cashLabel}</button>
        </form>
      </Receipt>
    }>
      <ClearCart />
      <Steps at={2} />
      <h1 className="mt-8 font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">One step<span className="block italic text-gold-light">to the fire</span></h1>
      <p className="mt-5 leading-7 text-blush">Order {order.number} is saved. The kitchen starts cooking once it is paid.</p>
    </MomentHero>
  );
}
