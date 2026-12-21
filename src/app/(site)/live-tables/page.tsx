import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock } from '@phosphor-icons/react/ssr';
import { getLiveSnapshot, getChrome } from '@/lib/data';
import { LiveTablesBoard } from '@/components/booking/LiveTablesBoard';
import { LiveDot } from '@/components/ui/LiveDot';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { tonightText } from '@/lib/booking';
import { getGuest } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Live tables', description: 'See which tables are free right now and book one in a minute.' };
export const dynamic = 'force-dynamic';

export default async function LiveTablesPage({ searchParams }: { searchParams: Promise<{ branch?: string; table?: string; time?: string }> }) {
  const sp = await searchParams;
  const [live, { branches }, guest] = await Promise.all([getLiveSnapshot(sp.branch), getChrome(), getGuest()]);
  const branch = sp.branch ?? branches[0].slug;
  const floorName = (id: string) => live.floors.find((f) => f.id === id)?.name.toLowerCase() ?? '';
  const listed = live.tables.filter((t) => t.status !== 'seated').sort((a, b) => (a.status === 'free' ? 0 : 1) - (b.status === 'free' ? 0 : 1) || a.number - b.number).slice(0, 16);
  return (
    <>
      <section className="pt-header">
        <div className="site-container pb-16 pt-10 lg:pb-24 lg:pt-14">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-cream"><LiveDot />Live now</p>
              <h1 className="mt-4 font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[3.5rem]">Pick your table<span className="block italic text-gold-light">while it is free</span></h1>
            </div>
            <div className="flex flex-col gap-5 lg:items-end">
              <nav aria-label="Branch" className="flex flex-wrap gap-2">
                {branches.map((b) => <Link key={b.slug} href={`/live-tables?branch=${b.slug}`} aria-current={b.slug === branch ? 'true' : undefined} className="chip">{b.name}</Link>)}
              </nav>
              <dl className="flex divide-x divide-line">
                {[[String(live.guestsInside), 'guests inside'], [String(live.tablesFree), 'tables free'], [`${live.nextTableInMinutes} min`, 'next table opens']].map(([v, l]) => (
                  <div key={l} className="px-5 first:pl-0 last:pr-0"><dd className="text-[2rem] font-semibold leading-none text-cream">{v}</dd><dt className="mt-1.5 text-xs text-blush">{l}</dt></div>
                ))}
              </dl>
            </div>
          </div>
          <div className="mt-10"><LiveTablesBoard live={live} initialTable={sp.table ? +sp.table : 15} initialTime={sp.time} dateText={tonightText()} signedIn={!!guest} branch={branch} /></div>
        </div>
      </section>
      <section className="bg-fade-left py-16 lg:py-24">
        <div className="site-container">
          <SectionHeading title="Every free table" italic="in one list" text="Prefer a list to a map? It updates at the same time." />
          <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {listed.map((t) => {
              const free = t.status === 'free';
              const inner = (
                <>
                  <span className={`grid size-11 shrink-0 place-items-center rounded-[2px] text-sm font-bold ${free ? 'bg-gold text-ink' : t.status === 'reserved' ? 'bg-cream text-ink' : 'border border-gold text-cream'}`}>{t.number}</span>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-cream">{t.seats} seats</span><span className="block text-xs text-blush">{t.area}, {floorName(t.floorId)}</span></span>
                  {free ? <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.08em] text-gold">Reserve</span>
                    : t.status === 'soon' ? <span className="flex items-center gap-1 text-xs text-cream"><Clock className="size-3.5" />{t.freeInMinutes} min</span>
                    : <span className="font-display text-sm italic text-blush">Reserved</span>}
                </>
              );
              return (
                <li key={t.number}>
                  {free ? <Link href={`/live-tables/book?table=${t.number}&guests=${Math.min(t.seats, 4)}&time=${encodeURIComponent('8:30 PM')}`} className="flex items-center gap-3 rounded-[4px] border border-line bg-raise/50 p-3 hover:border-gold">{inner}</Link>
                    : <div className="flex items-center gap-3 rounded-[4px] border border-line bg-raise/30 p-3">{inner}</div>}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
