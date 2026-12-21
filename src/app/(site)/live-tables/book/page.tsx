import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, CalendarBlank, Clock, Users } from '@phosphor-icons/react/ssr';
import { getLiveSnapshot, getChrome } from '@/lib/data';
import { BookingForm, HoldTimer } from '@/components/booking/BookingForm';
import { TIMES, tonightText } from '@/lib/booking';
import { getGuest } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Book your table' };
export const dynamic = 'force-dynamic';

export default async function BookPage({ searchParams }: { searchParams: Promise<{ table?: string; guests?: string; time?: string }> }) {
  const sp = await searchParams;
  const guest = await getGuest();
  if (!guest) {
    const back = `/live-tables/book?table=${encodeURIComponent(sp.table ?? '')}&guests=${encodeURIComponent(sp.guests ?? '')}&time=${encodeURIComponent(sp.time ?? '')}`;
    redirect(`/sign-in?next=${encodeURIComponent(back)}`);
  }
  const [live, { branches }] = await Promise.all([getLiveSnapshot(), getChrome()]);
  const t = live.tables.find((x) => x.number === Number(sp.table));
  const time = TIMES.includes(sp.time ?? '') ? sp.time! : '8:30 PM';
  if (!t) redirect('/live-tables');
  if (t.status === 'reserved' || t.status === 'seated') redirect(`/live-tables/taken?table=${t.number}&time=${encodeURIComponent(time)}`);
  const guests = Math.min(Math.max(Number(sp.guests) || 2, 1), t.seats);
  const floor = live.floors.find((f) => f.id === t.floorId);
  return (
    <section className="pt-header">
      <div className="site-container grid gap-10 pb-20 pt-10 lg:grid-cols-[1fr_380px] lg:gap-20 lg:pb-28 lg:pt-14">
        <div className="max-w-[640px]">
          <HoldTimer />
          <h1 className="mt-4 font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[3.5rem]">Who is<span className="block italic text-gold-light">the table for?</span></h1>
          <p className="mt-4 mb-8 text-blush">We keep table {t.number} for you while you fill this in.</p>
          <BookingForm table={t.number} guests={guests} time={time} guest={guest} />
        </div>
        <aside className="self-start overflow-hidden rounded-[4px] border border-line bg-deep/70 lg:sticky lg:top-28">
          <div className="relative h-48"><Image src="/images/pages/table-view.jpg" alt={`The view from table ${t.number}`} fill sizes="380px" className="object-cover" /></div>
          <div className="p-5">
            <h2 className="font-display text-[1.75rem] text-cream">Table {t.number}</h2>
            <p className="text-xs text-blush">{floor?.name}, {t.area.toLowerCase()}, {branches[0].name}</p>
            <ul className="mt-4 space-y-3 border-t border-line pt-4 text-sm text-cream">
              <li className="flex items-center gap-3"><CalendarBlank className="size-5 text-gold" />Tonight, {tonightText()}</li>
              <li className="flex items-center gap-3"><Clock className="size-5 text-gold" />{time}</li>
              <li className="flex items-center gap-3"><Users className="size-5 text-gold" />{guests} {guests === 1 ? 'guest' : 'guests'}</li>
            </ul>
            <Link href={`/live-tables?table=${t.number}`} className="link-caps mt-5">Change table or time <ArrowRight className="size-4" /></Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
