'use client';
import Link from 'next/link';
import { ArrowRight, ForkKnife, Sparkle } from '@/global/components/icons';
import { FlameMark } from '@/global/components/Logo';
import { WaiterButton, TableNav } from '@/qr-ordering/components/TableShell';
import { useTable } from '@/qr-ordering/components/TableProvider';
import { LiveOrderCard } from '@/qr-ordering/components/LiveOrderCard';
import { currentOrder } from '@/qr-ordering/lib/status';

/** First screen after the scan: which table you are at, and three clear choices. */
export default function Welcome() {
  const { visit, base, menu } = useTable();
  const now = currentOrder(visit);
  const loved = menu.items.filter((i) => i.popular && i.available).slice(0, 3);
  const hour = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Karachi' })) % 24;
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  if (visit.status === 'closed') {
    return (
      <div className="bg-fade-right min-h-dvh pb-28">
        <main id="main" className="mx-auto flex min-h-[80dvh] max-w-xl flex-col items-center justify-center px-6 text-center">
          <FlameMark className="size-12 text-gold" />
          <h1 className="mt-6 font-display text-[2rem] leading-tight">Thank you for dining with us</h1>
          <p className="mt-3 text-sm text-blush">This visit at table {visit.table} is closed. Your bill stays here, and you can rate the food.</p>
          <div className="mt-8 grid w-full gap-3"><Link href={`${base}/bill`} className="btn btn-gold">See the bill</Link><Link href={`${base}/rate`} className="btn btn-outline">Rate the food</Link></div>
        </main>
        <TableNav />
      </div>
    );
  }
  return (
    <div className="min-h-dvh bg-base pb-28">
      <section className="bg-fade-right relative overflow-hidden border-b border-line">
        <div className="mx-auto max-w-xl px-5 pb-8 pt-8">
          <div className="flex items-center gap-2.5"><FlameMark className="size-8 text-gold" /><p className="font-display text-xl">Ash Rasoi</p></div>
          <p className="mt-10 text-sm text-gold-light">{hello}, welcome to {visit.branch}</p>
          <h1 className="mt-2 font-display text-[3.25rem] leading-none">Table {visit.table}</h1>
          <p className="mt-2 text-sm text-blush">{visit.area}. Order from your phone, and your waiter brings it to the table.</p>
          <div className="mt-7 grid gap-3">
            <Link href={`${base}/menu`} className="btn btn-gold w-full"><ForkKnife weight="fill" className="size-4" />See the menu</Link>
            <Link href={`${base}/bell`} className="bell-cta btn w-full text-ink"><Sparkle weight="fill" className="size-4" />Ask Bell what to eat</Link>
            <WaiterButton large />
          </div>
        </div>
      </section>
      <main id="main" className="mx-auto max-w-xl space-y-6 px-4 pt-6">
        {now ? <LiveOrderCard order={now} /> : null}
        {loved.length ? (
          <section aria-labelledby="loved">
            <div className="flex items-end justify-between"><h2 id="loved" className="font-display text-xl">Loved at this table</h2><Link href={`${base}/menu`} className="link-caps">Menu <ArrowRight className="size-4" /></Link></div>
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {loved.map((i) => (
                <li key={i.id}><Link href={`${base}/menu?dish=${encodeURIComponent(i.id)}`} className="block overflow-hidden rounded-[4px] border border-line bg-rail hover:border-gold">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={i.image ?? '/images/menu/karahi.jpg'} alt="" className="aspect-square w-full object-cover" />
                  <p className="truncate px-2 py-2 text-xs font-semibold">{i.name}</p>
                </Link></li>
              ))}
            </ul>
          </section>
        ) : null}
        <p className="text-center text-xs text-mute">Everyone at this table who scans the code shares one order list and one bill.</p>
      </main>
      <TableNav />
    </div>
  );
}
