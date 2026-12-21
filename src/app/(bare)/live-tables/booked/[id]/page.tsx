import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle } from '@phosphor-icons/react/ssr';
import { getBooking } from '@/lib/data/orders';
import { MomentHero } from '@/components/ui/MomentHero';
import { Receipt, CHANNEL_TEXT } from '@/components/ui/Receipt';
import { ReceiptHead } from '@/components/ui/ReceiptHead';

export const metadata: Metadata = { title: 'Table booked' };
export const dynamic = 'force-dynamic';

export default async function Booked({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ p?: string }> }) {
  const pin = (await searchParams).p;
  const b = await getBooking((await params).id, pin);
  if (!b || pin !== b.phone.replace(/\D/g, '').slice(-4)) notFound();
  const rows: [string, string][] = [['Name', b.name], ['Phone', b.phone], ['We hold it until', b.holdUntil], ['Booked on', `${CHANNEL_TEXT[b.channel].split(',')[0]}, live map`], ['To pay now', 'Nothing, pay after dinner']];
  return (
    <MomentHero image="/images/pages/booked.jpg" card={
      <Receipt>
        <ReceiptHead left={b.branchName} right={`Booking ${b.number}`} />
        <div className="flex flex-col items-center text-center">
          <CheckCircle weight="fill" className="size-9 text-green-dark" />
          <h2 className="mt-2 font-display text-[1.75rem]">Table {b.table} is yours</h2>
          <p className="text-sm text-sub">{b.dateText} at {b.time}, for {b.guests} {b.guests === 1 ? 'guest' : 'guests'}</p>
        </div>
        <dl className="mt-5 space-y-2.5 text-xs">
          {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-sub">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}
        </dl>
        <Link href="/menu" className="btn btn-ink mt-6 w-full">Order food ahead</Link>
        <div className="mt-4 flex justify-center gap-8 text-xs font-semibold uppercase tracking-[0.08em]">
          <Link href="/contact" className="hover:underline">Get directions</Link>
          <Link href={`/contact?topic=booking&ref=${b.number}`} className="text-sub hover:underline">Cancel</Link>
        </div>
      </Receipt>
    }>
      <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-cream"><span className="size-2 rounded-full bg-live" />Booked</p>
      <h1 className="mt-5 font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">See you<span className="block italic text-gold-light">by the fire</span></h1>
      <p className="mt-5 leading-7 text-blush">Your table now shows as reserved for everyone else. We sent the details to your phone.</p>
    </MomentHero>
  );
}
