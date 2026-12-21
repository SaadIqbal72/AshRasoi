import type { Metadata } from 'next';
import Link from 'next/link';
import { Armchair, CheckCircle, WarningCircle } from '@phosphor-icons/react/ssr';
import { MomentHero } from '@/components/ui/MomentHero';
import { Receipt } from '@/components/ui/Receipt';
import { ReceiptHead } from '@/components/ui/ReceiptHead';

export const metadata: Metadata = { title: 'Your table', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Visit = { guestKey: string; table: number; area: string; seats: number; branch: string; branchSlug: string };

/** Where a table's QR code points. Opening it starts the visit, so the table shows as taken on the live map. */
async function openTable(token: string): Promise<Visit | 'sample' | null> {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') return 'sample';
  if (!/^[\w-]{4,64}$/.test(token)) return null;
  const { createClient } = await import('@/lib/supabase/server');
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('open_table_web', { p_token: token });
  if (error || !data) return null;
  return data as unknown as Visit;
}

export default async function TableScan({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const v = await openTable(token);
  const now = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });
  const ok = v && v !== 'sample';
  return (
    <MomentHero image="/images/pages/empty-room.jpg" imageMobile="/images/pages/empty-room-mobile.jpg" card={
      <Receipt>
        <ReceiptHead left={ok ? v.branch : 'Ash Rasoi'} right={now} />
        <div className="flex flex-col items-center text-center">
          {ok ? <CheckCircle weight="fill" className="size-9 text-green-dark" /> : <WarningCircle weight="fill" className="size-9 text-live" />}
          <h2 className="mt-2 font-display text-[1.75rem]">{ok ? `Table ${v.table}` : v === 'sample' ? 'Sample mode' : 'Code not found'}</h2>
          <p className="text-sm text-sub">
            {ok ? `${v.area}, ${v.seats} seats` : v === 'sample' ? 'Table QR codes work once the site is connected to Supabase.' : 'This QR code is not linked to a table. Please ask a waiter.'}
          </p>
        </div>
        <div className="receipt-rule my-5" />
        <Link href="/menu" className="btn btn-ink w-full">See the menu</Link>
        {ok ? <Link href={`/live-tables?branch=${v.branchSlug}`} className="mt-3 flex items-center justify-center gap-2 py-2 text-xs font-semibold uppercase tracking-[0.08em] hover:underline"><Armchair className="size-4" />See the live room</Link> : null}
      </Receipt>
    }>
      <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">{ok ? 'Welcome,' : 'Hello,'}<span className="block italic text-gold-light">{ok ? 'you are seated' : 'scan again'}</span></h1>
      <p className="mt-5 leading-7 text-blush">{ok ? 'Your table is now marked as taken on our live map. A waiter will be with you shortly.' : 'Point your camera at the code on your table.'}</p>
    </MomentHero>
  );
}
