import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Armchair, Envelope, ForkKnife, Globe, MapPin, Moped, Money, Phone, Receipt as ReceiptIcon, SignOut, User, CreditCard, DeviceMobile, QrCode } from '@/global/components/icons';
import { ProfilePhoto } from '@/website/components/account/ProfilePhoto';
import { getGuest } from '@/website/lib/auth/session';
import { listAccount } from '@/website/lib/data/orders';
import { getSavedAddresses } from '@/website/lib/data';
import { Addresses, ProfileForm } from '@/website/components/account/AccountParts';
import { signOutAction } from '@/website/actions/auth';
import { rupees } from '@/global/lib/format';
import { trackHref } from '@/website/lib/ids';

export const metadata = { title: 'My account' };
export const dynamic = 'force-dynamic';

const PAY = { cod: ['Cash on delivery', Money], card: ['Paid online, card', CreditCard], wallet: ['Paid online, JazzCash', DeviceMobile], pay_at_table: ['Paid at the table', Money] };
const CH = { website: ['Website', Globe], mobile_app: ['Mobile app', DeviceMobile], qr_table: ['QR at table', QrCode], chat_bell: ['Chat with Bell', Globe], whatsapp: ['WhatsApp', Globe], phone: ['Phone', Globe] };

function dateText(o) {
  const d = new Date(o.placedAt), now = new Date();
  const same = d.toDateString() === now.toDateString();
  return same ? `Today, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' })}` : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Karachi' });
}

export default async function AccountPage() {
  const guest = await getGuest();
  if (!guest) redirect('/sign-in?next=/account');
  const [{ orders, bookings }, addresses] = await Promise.all([listAccount(), getSavedAddresses()]);
  const first = guest.name.split(' ')[0];
  const live = orders.filter((o) => o.stage !== 'delivered');
  const next = bookings[0];
  const nav = [['orders', 'Orders', ReceiptIcon], ['tables', 'Tables', Armchair], ['addresses', 'Addresses', MapPin], ['profile', 'Profile', User]];
  const stats = [['Orders', orders.length, ReceiptIcon, '#orders'], ['On the way', live.length, Moped, '#orders'], ['Table bookings', bookings.length, Armchair, '#tables'], ['Saved addresses', addresses.length, MapPin, '#addresses']];
  const since = guest.since ? new Date(guest.since).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' }) : null;
  return (
    <section className="pt-header">
      <div className="site-container pb-20 pt-10 lg:pb-28 lg:pt-14">
        {/* who is signed in, with their photo, numbers and the next things they may want to do */}
        <div className="relative overflow-hidden rounded-[8px] border border-line bg-[linear-gradient(135deg,var(--color-deep),rgb(94_21_28/.6))] p-6 lg:p-8">
          <span aria-hidden className="absolute -right-20 -top-24 size-72 rounded-full bg-[radial-gradient(circle,rgb(212_175_55/.18),transparent_65%)]" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:text-left">
              <ProfilePhoto name={guest.name} photo={guest.avatar} />
              <div className="min-w-0">
                <p className="eyebrow">My account</p>
                <h1 className="mt-1 font-display text-[2.25rem] leading-[1.05] text-cream lg:text-[3rem]">Welcome back,<span className="block italic text-gold-light">{first}</span></h1>
                <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-sm text-blush sm:justify-start">
                  {guest.email ? <span className="inline-flex items-center gap-1.5"><Envelope className="size-4 text-gold" />{guest.email}</span> : null}
                  {guest.phone ? <span className="inline-flex items-center gap-1.5"><Phone className="size-4 text-gold" />{guest.phone}</span> : null}
                  {since ? <span className="inline-flex items-center gap-1.5"><User className="size-4 text-gold" />Guest since {since}</span> : null}
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <Link href="/menu" className="btn btn-gold btn-sm"><ForkKnife className="size-4" />Order food</Link>
              <Link href="/live-tables" className="btn btn-outline btn-sm"><Armchair className="size-4" />Book a table</Link>
            </div>
          </div>
          <ul className="relative mt-8 grid grid-cols-2 gap-3 border-t border-line pt-6 lg:grid-cols-4">
            {stats.map(([label, value, I, href]) => (
              <li key={label}>
                <a href={href} className="group flex items-center gap-3 rounded-[6px] border border-line/70 bg-base/40 p-3.5 transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/70 hover:bg-raise/60">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold/10 text-gold transition-colors duration-300 group-hover:bg-gold group-hover:text-ink"><I className="size-5" /></span>
                  <span><span className="block font-display text-2xl leading-none text-cream">{value}</span><span className="mt-1 block text-xs text-blush">{label}</span></span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-10 grid gap-10 lg:grid-cols-[200px_1fr] lg:gap-16">
          <nav aria-label="Account" className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 lg:sticky lg:top-28 lg:mx-0 lg:flex-col lg:self-start lg:rounded-[8px] lg:border lg:border-line lg:bg-deep/60 lg:p-2">
            {nav.map(([id, label, I], i) => <a key={id} href={`#${id}`} className={`group flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors duration-300 lg:rounded-[6px] ${i === 0 ? 'bg-gold text-ink' : 'border border-line text-cream hover:border-gold hover:bg-raise lg:border-transparent'}`}><I className="size-4" />{label}</a>)}
            <form action={signOutAction} className="lg:mt-2 lg:border-t lg:border-line lg:pt-2"><button className="flex shrink-0 items-center gap-3 rounded-[6px] px-4 py-2.5 text-sm text-blush transition-colors hover:bg-raise hover:text-cream"><SignOut className="size-4" />Sign out</button></form>
          </nav>
          <div className="min-w-0 space-y-16">
            <section id="orders" aria-labelledby="orders-title" className="scroll-mt-28">
              <h2 id="orders-title" className="flex items-center gap-3 font-display text-[1.75rem] text-cream"><span className="grid size-10 place-items-center rounded-full bg-gold/10 text-gold"><ReceiptIcon className="size-5" /></span>Your orders</h2>
              <ul className="mt-5 divide-y divide-line overflow-hidden rounded-[8px] border border-line bg-deep/40 px-4 sm:px-5">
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
              {!orders.length ? <p className="mt-3 text-sm text-blush">No orders yet. <Link href="/menu" className="text-gold underline">Start with the menu</Link>.</p> : !live.length ? <p className="mt-3 text-sm text-blush">Nothing on the way right now.</p> : null}
            </section>

            <section id="tables" aria-labelledby="tables-title" className="scroll-mt-28">
              <h2 id="tables-title" className="flex items-center gap-3 font-display text-[1.75rem] text-cream"><span className="grid size-10 place-items-center rounded-full bg-gold/10 text-gold"><Armchair className="size-5" /></span>Your tables</h2>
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
              <h2 id="addr-title" className="mb-5 flex items-center gap-3 font-display text-[1.75rem] text-cream"><span className="grid size-10 place-items-center rounded-full bg-gold/10 text-gold"><MapPin className="size-5" /></span>Saved addresses</h2>
              <Addresses initial={addresses} />
            </section>

            <section id="profile" aria-labelledby="profile-title" className="scroll-mt-28">
              <h2 id="profile-title" className="mb-5 flex items-center gap-3 font-display text-[1.75rem] text-cream"><span className="grid size-10 place-items-center rounded-full bg-gold/10 text-gold"><User className="size-5" /></span>Your profile</h2>
              <ProfileForm guest={guest} />
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
