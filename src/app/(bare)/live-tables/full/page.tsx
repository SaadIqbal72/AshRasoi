import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react/ssr';
import { getChrome } from '@/lib/data';
import { MomentHero } from '@/components/ui/MomentHero';
import { Receipt } from '@/components/ui/Receipt';
import { ReceiptHead } from '@/components/ui/ReceiptHead';
import { WaitlistForm } from '@/components/booking/WaitlistForm';
import { TIMES, FULL_TIMES, shortTime } from '@/lib/booking';

export const metadata: Metadata = { title: 'Full at this time' };

const SAY: Record<string, string> = { '8:00': 'Eight', '8:30': 'Eight thirty', '9:00': 'Nine', '9:30': 'Nine thirty', '10:00': 'Ten', '10:30': 'Ten thirty' };

export default async function Full({ searchParams }: { searchParams: Promise<{ time?: string }> }) {
  const time = TIMES.includes((await searchParams).time ?? '') ? (await searchParams).time! : '9:30 PM';
  const { branchName, branches } = await getChrome();
  const other = branches.find((b) => b.slug !== branches[0].slug && b.isOpen);
  const times = TIMES.slice(1).filter((t) => !FULL_TIMES.includes(t)).slice(0, 4);
  return (
    <MomentHero image="/images/pages/empty-room.jpg" imageMobile="/images/pages/empty-room-mobile.jpg" card={
      <Receipt>
        <ReceiptHead left={branchName} right={new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })} />
        <h2 className="font-display text-xl">Same night, other times</h2>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {times.map((t, i) => <Link key={t} href={`/live-tables?time=${encodeURIComponent(t)}`} className={`grid h-9 place-items-center rounded-[2px] text-xs font-semibold ${i === 0 ? 'bg-gold text-ink' : 'bg-ink text-cream hover:bg-base'}`}>{shortTime(t)}</Link>)}
        </div>
        <div className="receipt-rule my-5" />
        <h2 className="font-display text-xl">Same time, other kitchen</h2>
        {other ? (
          <Link href={`/live-tables?branch=${other.slug}`} className="mt-3 flex items-center justify-between">
            <span><span className="block text-sm font-semibold">{other.name}</span><span className="block text-xs text-sub">{other.liveNote} at {shortTime(time)} PM</span></span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.08em]">Choose <ArrowRight className="size-4" /></span>
          </Link>
        ) : null}
        <div className="receipt-rule my-5" />
        <WaitlistForm time={time} />
      </Receipt>
    }>
      <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">{SAY[shortTime(time)] ?? shortTime(time)}<span className="block italic text-gold-light">is full tonight</span></h1>
      <p className="mt-5 leading-7 text-blush">Every table is taken at that time. These are close, or we can send you a message when one opens.</p>
    </MomentHero>
  );
}
