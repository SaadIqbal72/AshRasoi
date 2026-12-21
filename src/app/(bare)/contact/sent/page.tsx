import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle } from '@phosphor-icons/react/ssr';
import { MomentHero } from '@/components/ui/MomentHero';
import { Receipt } from '@/components/ui/Receipt';
import { ReceiptHead } from '@/components/ui/ReceiptHead';
import { getChrome } from '@/lib/data';

export const metadata: Metadata = { title: 'Message sent' };

const TEXT: Record<string, { title: string; italic: string; lead: string; card: string }> = {
  waitlist: { title: 'You are on', italic: 'the waiting list', lead: 'When a table opens at that time, we send you a message straight away. Reply YES to take it.', card: 'You are on the list' },
  event: { title: 'Let us plan', italic: 'something good', lead: 'Our events team reads every enquiry. You hear from us today, between 1:00 PM and 9:00 PM.', card: 'Enquiry sent' },
  default: { title: 'We have it,', italic: 'thank you', lead: 'Someone from the kitchen reads every message. You hear from us today, before 9:00 PM.', card: 'Message sent' },
};

export default async function Sent({ searchParams }: { searchParams: Promise<{ kind?: string; phone?: string }> }) {
  const sp = await searchParams;
  const t = TEXT[sp.kind ?? ''] ?? TEXT.default;
  const { branchName } = await getChrome();
  const phone = (sp.phone ?? '').replace(/[^0-9 +]/g, '').slice(0, 16);
  return (
    <MomentHero image="/images/pages/empty-room.jpg" imageMobile="/images/pages/empty-room-mobile.jpg" card={
      <Receipt>
        <ReceiptHead left={branchName} right={new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })} />
        <div className="flex flex-col items-center text-center">
          <CheckCircle weight="fill" className="size-9 text-green-dark" />
          <h2 className="mt-2 font-display text-[1.75rem]">{t.card}</h2>
          {phone ? <p className="text-sm text-sub">We will call {phone}</p> : null}
        </div>
        <div className="receipt-rule my-5" />
        <Link href="/menu" className="btn btn-ink w-full">See the menu</Link>
        <Link href="/" className="mt-3 block py-2 text-center text-xs font-semibold uppercase tracking-[0.08em] hover:underline">Back to home</Link>
      </Receipt>
    }>
      <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">{t.title}<span className="block italic text-gold-light">{t.italic}</span></h1>
      <p className="mt-5 leading-7 text-blush">{t.lead}</p>
    </MomentHero>
  );
}
