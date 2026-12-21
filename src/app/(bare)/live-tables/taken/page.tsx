import type { Metadata } from 'next';
import Link from 'next/link';
import { WarningCircle } from '@phosphor-icons/react/ssr';
import { getLiveSnapshot, getChrome } from '@/lib/data';
import { MomentHero } from '@/components/ui/MomentHero';
import { Receipt } from '@/components/ui/Receipt';
import { ReceiptHead } from '@/components/ui/ReceiptHead';
import { TIMES } from '@/lib/booking';

export const metadata: Metadata = { title: 'Table taken' };
export const dynamic = 'force-dynamic';

export default async function Taken({ searchParams }: { searchParams: Promise<{ table?: string; time?: string }> }) {
  const sp = await searchParams;
  const time = TIMES.includes(sp.time ?? '') ? sp.time! : '8:30 PM';
  const [live, { branchName }] = await Promise.all([getLiveSnapshot(), getChrome()]);
  const n = Number(sp.table) || 11;
  const gone = live.tables.find((t) => t.number === n);
  const others = live.tables.filter((t) => t.status === 'free' && t.number !== n).sort((a, b) => Math.abs(a.seats - (gone?.seats ?? 4)) - Math.abs(b.seats - (gone?.seats ?? 4))).slice(0, 3);
  const floorName = (id: string) => live.floors.find((f) => f.id === id)?.name.toLowerCase();
  return (
    <MomentHero image="/images/pages/empty-room.jpg" imageMobile="/images/pages/empty-room-mobile.jpg" card={
      <Receipt>
        <ReceiptHead left={branchName} right={time} />
        <p className="flex items-center gap-2 text-sm font-semibold"><WarningCircle weight="fill" className="size-5" />Table {n} is no longer free</p>
        <h2 className="mt-4 font-display text-xl">Free at {time}</h2>
        <ul className="mt-3 space-y-2">
          {others.map((t) => (
            <li key={t.number}>
              <Link href={`/live-tables/book?table=${t.number}&guests=${Math.min(t.seats, 4)}&time=${encodeURIComponent(time)}`} className="flex items-center gap-3 rounded-[2px] bg-ink p-3 text-cream hover:bg-base">
                <span className="grid size-10 place-items-center rounded-[2px] bg-gold text-sm font-bold text-ink">{t.number}</span>
                <span className="flex-1"><span className="block text-sm font-semibold">{t.seats} seats</span><span className="block text-xs text-blush">{t.area}, {floorName(t.floorId)}</span></span>
                <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-gold">Reserve</span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/live-tables" className="btn btn-ink mt-4 w-full">Back to the map</Link>
      </Receipt>
    }>
      <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4rem]">Someone was<span className="block italic text-gold-light">one second faster</span></h1>
      <p className="mt-5 leading-7 text-blush">Table {n} was booked while you were choosing. Nothing was saved, so please pick another one.</p>
    </MomentHero>
  );
}
