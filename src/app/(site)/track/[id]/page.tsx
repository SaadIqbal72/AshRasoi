import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { cleanPhone } from '@/lib/validate';
import { Check, MapPin, Moped, Phone } from '@phosphor-icons/react/ssr';
import { getOrder } from '@/lib/data/orders';
import { orderFromSlug, orderSlug } from '@/lib/ids';
import { RouteMap } from '@/components/order/RouteMap';
import { LiveRiderMap } from '@/components/order/LiveRiderMap';
import { getRiderView } from '@/lib/data/tracking';
import { Receipt, ReceiptLines, ReceiptTotals, PaymentBox } from '@/components/ui/Receipt';
import { PrintButton } from '@/components/order/PrintButton';

export const metadata: Metadata = { title: 'Track your order' };
export const dynamic = 'force-dynamic';

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];

export default async function TrackOrder({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  const pin = (await searchParams).p;
  const order = await getOrder(orderFromSlug((await params).id), pin);
  if (!order) redirect('/track');
  // The link carries the last 4 digits of the phone, so a guessed order number shows nothing private.
  if (pin !== cleanPhone(order.customer.phone).slice(-4)) redirect('/track');
  const riderView = order.service === 'delivery' ? await getRiderView(order.number, pin!) : null;
  const stageIdx = order.timeline.findIndex((s) => s.stage === order.stage);
  const left = order.stage === 'delivered' ? 0 : order.stage === 'on_the_way' ? 14 : order.service === 'delivery' ? 38 : 20;
  const title = order.stage === 'delivered' ? ['Enjoy', 'your dinner'] : left <= 20 ? [`${WORDS[left]} minutes`, 'to dinner'] : ['On the fire', 'right now'];
  return (
    <section className="pt-header">
      <div className="site-container pb-20 pt-10 lg:pb-28 lg:pt-14">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-cream"><span className="size-2 rounded-full bg-live" />Order {order.number}</p>
        <h1 className="mt-4 font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[3.5rem]">{title[0]}<span className="block italic text-gold-light">{title[1]}</span></h1>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_440px] lg:gap-6">
          <div>
            {order.service === 'delivery' ? (riderView?.kitchen ? <LiveRiderMap order={orderSlug(order.number)} pin={pin!} initial={riderView} /> : <RouteMap stage={order.stage} />) : <div className="grid aspect-[4/3] place-items-center rounded-[4px] border border-line text-blush">{order.service === 'pickup' ? 'Pick it up at the counter' : 'We bring it to your table'}</div>}
            {order.address ? <p className="mt-4 flex items-center gap-2 text-sm text-blush"><MapPin className="size-4 text-gold" />{order.address}.{order.riderNote ? ` ${order.riderNote}.` : ''}</p> : null}
          </div>
          <div className="space-y-5">
            <ol className="space-y-0">
              {order.timeline.map((s, i) => {
                const done = i < stageIdx || (i === stageIdx && order.stage === 'delivered'); const now = i === stageIdx && !done;
                return (
                  <li key={s.stage} className="relative flex items-center gap-4 pb-6 last:pb-0">
                    {i < order.timeline.length - 1 ? <span aria-hidden className={`absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-px ${i < stageIdx ? 'bg-gold' : 'bg-line'}`} /> : null}
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full ${done ? 'bg-gold text-ink' : now ? 'border-2 border-gold' : 'border border-mute'}`}>{done ? <Check weight="bold" className="size-3.5" /> : now ? <span className="size-2.5 rounded-full bg-gold" /> : null}</span>
                    <span className={`flex-1 text-sm ${now ? 'font-semibold text-cream' : done ? 'text-cream' : 'text-mute'}`}>{s.label}{now ? <span className="sr-only"> (now)</span> : null}</span>
                    <span className="text-xs text-blush">{s.at ?? ''}</span>
                  </li>
                );
              })}
            </ol>
            {order.rider && order.stage === 'on_the_way' ? (
              <div className="flex items-center gap-3 rounded-[4px] border border-line p-3">
                <span className="grid size-10 place-items-center rounded-full border border-gold text-gold"><Moped className="size-5" /></span>
                <div className="flex-1"><p className="text-sm font-semibold text-cream">{order.rider.name} has your order</p><p className="text-xs text-blush">Ash Rasoi rider</p></div>
                <a href={`tel:${order.rider.phone.replace(/\s/g, '')}`} aria-label={`Call ${order.rider.name}`} className="grid size-10 place-items-center rounded-[2px] bg-gold text-ink"><Phone className="size-5" /></a>
              </div>
            ) : null}
            <Link href="/contact" className="btn btn-outline w-full">Contact the restaurant</Link>
            <Receipt>
              <div className="flex items-baseline justify-between"><h2 className="font-display text-xl">Order {order.number}</h2><span className="text-xs font-semibold text-sub">{order.payment === 'cod' ? 'COD' : order.payment === 'pay_at_table' ? 'At table' : order.paymentStatus === 'paid' ? 'Paid online' : 'Not paid yet'}</span></div>
              <div className="receipt-rule my-4" />
              <ReceiptLines lines={order.lines} />
              <div className="receipt-rule my-4" />
              <ReceiptTotals t={order.totals} code={order.code} />
              <div className="mt-4"><PaymentBox payment={order.payment} total={order.totals.total} channel={order.channel} status={order.paymentStatus} /></div>
              <PrintButton />
            </Receipt>
          </div>
        </div>
      </div>
    </section>
  );
}
