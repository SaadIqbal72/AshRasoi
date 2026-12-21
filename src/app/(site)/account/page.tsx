import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Armchair, Globe, MapPin, Money, Receipt as ReceiptIcon, SignOut, User, CreditCard, DeviceMobile, QrCode } from '@phosphor-icons/react/ssr';
import { getGuest } from '@/lib/auth/session';
import { listAccount } from '@/lib/data/orders';
import { getSavedAddresses } from '@/lib/data';
import { Addresses, ProfileForm } from '@/components/account/AccountParts';
import { Avatar } from '@/components/ui/Avatar';
import { signOutAction } from '@/app/actions/auth';
import { rupees } from '@/lib/format';
import { trackHref } from '@/lib/ids';
import type { PlacedOrder } from '@/types/domain';

export const metadata: Metadata = { title: 'My account' };
export const dynamic = 'force-dynamic';

const PAY = { cod: ['Cash on delivery', Money], card: ['Paid online, card', CreditCard], wallet: ['Paid online, JazzCash', DeviceMobile], pay_at_table: ['Paid at the table', Money] } as const;
const CH = { website: ['Website', Globe], mobile_app: ['Mobile app', DeviceMobile], qr_table: ['QR at table', QrCode], chat_bell: ['Chat with Bell', Globe], whatsapp: ['WhatsApp', Globe], phone: ['Phone', Globe] } as const;

function dateText(o: PlacedOrder) {
  const d = new Date(o.placedAt), now = new Date();
  const same = d.toDateString() === now.toDateString();
  return same ? `Today, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })}` : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Karachi' });
}

export default async function AccountPage() {
  const guest = await getGuest();
  if (!guest) redirect('/sign-in?next=/account');
  const [{ orders, bookings }, addresses] = await Promise.all([listAccount(), getSavedAddresses()]);
  const first = guest.name.split(' ')[0];
  // A guest whose account is under an hour old has not been here before: say "Welcome", not "Welcome back".
  const isNew = !!guest.since && Date.now() - new Date(guest.since).getTime() < 60 * 60 * 1000 && !orders.length && !bookings.length;
  const live = orders.filter((o) => o.stage !== 'delivered');
  const next = bookings[0];
  const nav = [['orders', 'Orders', ReceiptIcon], ['tables', 'Tables', Armchair], ['addresses', 'Addresses', MapPin], ['profile', 'Profile', User]] as const;
  return (
    <section className="pt-header">
      <div className="site-container pb-20 pt-10 lg:pb-28 lg:pt-14">
        <div className="flex items-center gap-5 lg:gap-7">
          <Avatar name={guest.name} src={guest.avatar} size={72} />
          <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[3.5rem]">{isNew ? 'Welcome,' : 'Welcome back,'}<span className="block italic text-gold-light">{first}</span></h1>
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[180px_1fr] lg:gap-20">
          <nav aria-label="Account" className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 lg:sticky lg:top-28 lg:mx-0 lg:flex-col lg:self-start lg:px-0">
            {nav.map(([id, label, I], i) => <a key={id} href={`#${id}`} className={`flex shrink-0 items-center gap-3 rounded-[2px] px-3 py-2.5 text-sm font-semibold ${i === 0 ? 'bg-gold text-ink' : 'text-cream hover:bg-raise'}`}><I className="size-4" />{label}</a>)}
            <form action={signOutAction} className="lg:mt-4 lg:border-t lg:border-line lg:pt-4"><button className="flex shrink-0 items-center gap-3 px-3 py-2.5 text-sm text-blush hover:text-cream"><SignOut className="size-4" />Sign out</button></form>
          </nav>
          <div className="min-w-0 space-y-16">
            <section id="orders" aria-labelledby="orders-title" className="scroll-mt-28">
              <h2 id="orders-title" className="font-display text-[2rem] text-cream">Your orders</h2>
              <ul className="mt-5 divide-y divide-line border-y border-line">
                {orders.map((o) => {
                  const [pt, PI] = PAY[o.payment], [ct, CI] = CH[o.channel]; const on = o.stage !== 'delivered';
                  return (
                    <li key={o.number} className="grid gap-3 py-4 sm:grid-cols-[130px_1fr_auto] sm:items-center sm:gap-6">
                      <div><p className="text-sm font-semibold text-cream">Order {o.number}</p><p className="text-xs text-blush">{dateText(o)}</p></div>
                      <div className="min-w-0">
                        <p className="truncate text-sm text-cream">{o.lines.map((l) => (l.quantity > 1 ? `${l.quantity} ${l.name.toLowerCase()}` : l.name)).join(', ').replace(/^./, (c) => c.toUpperCase())}</p>
                        <div className="mt-1.5 flex flex-wrap gap-2 text-[0.6875rem] text-blush">
                          <span className="inline-flex items-center gap-1 rounded-[2px] border border-line px-1.5 py-0.5"><PI className="size-3" />{pt}</span>
                          <span className="inline-flex items-center gap-1 rounded-[2px] border border-line px-1.5 py-0.5"><CI className="size-3" />{ct}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-5 sm:justify-end">
                        <span className={`rounded-[2px] px-2 py-1 text-[0.6875rem] font-semibold ${on ? 'bg-gold text-ink' : 'border border-line text-blush'}`}>{on ? (o.stage === 'on_the_way' ? 'On the way' : 'Cooking') : 'Delivered'}</span>
                        <span className="text-sm font-semibold text-gold-light">{rupees(o.totals.total)}</span>
                        {on ? <Link href={trackHref(o)} className="link-caps !text-[0.6875rem]">Track</Link> : <Link href="/menu" className="link-caps !text-[0.6875rem]">Order again</Link>}
                      </div>
                    </li>
                  );
                })}
              </ul>
              {!live.length ? <p className="mt-3 text-sm text-blush">Nothing on the way right now.</p> : null}
            </section>

            <section id="tables" aria-labelledby="tables-title" className="scroll-mt-28">
              <h2 id="tables-title" className="font-display text-[2rem] text-cream">Your tables</h2>
              {next ? (
                <div className="mt-5 grid overflow-hidden rounded-[4px] border border-line bg-raise/60 sm:grid-cols-[260px_1fr]">
                  <div className="relative h-44 sm:h-auto"><Image src="/images/pages/table-view.jpg" alt="" fill sizes="260px" className="object-cover" /></div>
                  <div className="p-5">
                    <p className="flex items-center gap-2 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-cream"><span className="size-2 rounded-full bg-live" />{next.dateText}</p>
                    <p className="mt-2 font-display text-[1.75rem] text-cream">Table {next.table}, {next.time}</p>
                    <p className="text-sm text-blush">{next.guests} guests, {next.branchName.replace('Ash Rasoi, ', '')}, {next.area.toLowerCase()}</p>
                    <Link href={`/live-tables/booked/${next.number}?p=${next.phone.replace(/\D/g, '').slice(-4)}`} className="link-caps mt-4 !text-[0.6875rem]">See the booking <ArrowRight className="size-3.5" /></Link>
                  </div>
                </div>
              ) : <p className="mt-3 text-sm text-blush">No table booked yet. <Link href="/live-tables" className="text-gold underline">Pick one on the map</Link>.</p>}
              <ul className="mt-3 divide-y divide-line">
                {(process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' ? [] : [{ t: 6, d: '28 November, 4 guests' }, { t: 18, d: '9 November, 8 guests' }]).map((x) => (
                  <li key={x.t} className="flex items-center justify-between py-3">
                    <span><span className="block text-sm font-semibold text-cream">Table {x.t}</span><span className="block text-xs text-blush">{x.d}</span></span>
                    <Link href={`/live-tables?table=${x.t}`} className="link-caps !text-[0.6875rem]">Book again <ArrowRight className="size-3.5" /></Link>
                  </li>
                ))}
              </ul>
            </section>

            <section id="addresses" aria-labelledby="addr-title" className="scroll-mt-28">
              <h2 id="addr-title" className="mb-5 font-display text-[2rem] text-cream">Saved addresses</h2>
              <Addresses initial={addresses} />
            </section>

            <section id="profile" aria-labelledby="profile-title" className="scroll-mt-28">
              <h2 id="profile-title" className="mb-5 font-display text-[2rem] text-cream">Your profile</h2>
              <ProfileForm guest={guest} />
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
