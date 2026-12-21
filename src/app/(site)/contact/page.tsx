import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Envelope, FacebookLogo, InstagramLogo, MapPin, Phone, TiktokLogo, WhatsappLogo, ForkKnife } from '@phosphor-icons/react/ssr';
import { getChrome } from '@/lib/data';
import { ContactForm } from '@/components/content/ContactForm';
import { Monogram } from '@/components/ui/Monogram';

export const metadata: Metadata = { title: 'Contact', description: 'Call, message or visit Ash Rasoi in Gulberg, DHA Phase 5 and Johar Town.' };

const HOURS = [
  { days: 'Monday to Thursday', hours: '1:00 PM to 1:00 AM', idx: [1, 2, 3, 4] },
  { days: 'Friday and Saturday', hours: '1:00 PM to 2:00 AM', idx: [5, 6] },
  { days: 'Sunday', hours: '12:00 PM to 1:00 AM', idx: [0] },
];
const SOCIAL = { instagram: InstagramLogo, facebook: FacebookLogo, tiktok: TiktokLogo, whatsapp: WhatsappLogo };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ branch?: string; topic?: string; ref?: string }> }) {
  const sp = await searchParams;
  const { site, branches } = await getChrome();
  const b = branches.find((x) => x.slug === sp.branch) ?? branches[0];
  const today = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi' })).getDay();
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Ash Rasoi ${b.address} Lahore`)}`;
  const cards = [
    { icon: Phone, label: 'Call the kitchen', value: b.phone, link: 'Call now', href: `tel:${b.phone.replace(/\s/g, '')}` },
    { icon: WhatsappLogo, label: 'WhatsApp', value: '0300 555 0164', link: 'Start a chat', href: 'https://wa.me/923005550164' },
    { icon: Envelope, label: 'Email', value: site.email, link: 'Write an email', href: `mailto:${site.email}` },
    { icon: MapPin, label: 'Address', value: b.address, link: 'Get directions', href: maps },
  ];
  return (
    <>
      <section className="pt-header">
        <div className="site-container flex flex-col gap-6 pb-8 pt-10 lg:flex-row lg:items-end lg:justify-between lg:pt-14">
          <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[3.5rem]">Find us<span className="block italic text-gold-light">by the smoke</span></h1>
          <nav aria-label="Branch" className="flex flex-wrap gap-2">
            {branches.map((x) => <Link key={x.slug} href={`/contact?branch=${x.slug}`} aria-current={x.slug === b.slug ? 'true' : undefined} className="chip" scroll={false}>{x.name}</Link>)}
          </nav>
        </div>
        <div className="relative h-[300px] overflow-hidden bg-[#3a070c] lg:h-[400px]" role="img" aria-label={`Map showing Ash Rasoi ${b.name}`}>
          <svg viewBox="0 0 1440 400" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
            <g transform="rotate(-14 720 200)" stroke="#5e151c" strokeWidth="9">
              {Array.from({ length: 26 }, (_, i) => <line key={`v${i}`} x1={-200 + i * 80} y1="-400" x2={-200 + i * 80} y2="800" />)}
              {Array.from({ length: 16 }, (_, i) => <line key={`h${i}`} x1="-400" y1={-300 + i * 70} x2="1800" y2={-300 + i * 70} />)}
            </g>
            <rect x="860" y="40" width="140" height="120" fill="#264d34" opacity=".45" transform="rotate(-14 930 100)" />
            <line x1="-50" y1="330" x2="1500" y2="110" stroke="#7c3237" strokeWidth="18" />
          </svg>
          <a href={maps} target="_blank" rel="noreferrer" className="absolute left-1/2 top-[42%] flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-[2px] bg-gold px-3 py-2 text-ink shadow-lg">
            <ForkKnife weight="fill" className="size-4" /><span><span className="block text-xs font-semibold">Ash Rasoi, {b.name}</span><span className="block text-[0.625rem]">Open in Google Maps</span></span>
          </a>
        </div>
      </section>

      <section aria-label="Ways to reach us" className="bg-base">
        <ul className="site-container grid gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-4 lg:pt-8">
          {cards.map((c) => (
            <li key={c.label} className="rounded-[4px] border border-line bg-deep/90 p-5">
              <span className="grid size-10 place-items-center rounded-full border border-gold text-gold"><c.icon className="size-5" /></span>
              <p className="mt-4 text-xs text-blush">{c.label}</p>
              <p className="font-semibold text-cream">{c.value}</p>
              <a href={c.href} target={c.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="link-caps mt-3 !text-[0.6875rem]">{c.link} <ArrowRight className="size-3.5" /></a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Write to us and opening hours" className="relative overflow-hidden bg-fade-left py-16 lg:py-24">
        <Monogram className="-right-24 bottom-0 size-[420px]" />
        <div className="site-container relative grid gap-6 lg:grid-cols-[1fr_400px] lg:items-start lg:gap-6">
          <ContactForm branch={b.name} initialTopic={sp.topic} initialRef={sp.ref} />
          <div className="space-y-6">
            <div className="rounded-[4px] border border-line bg-deep/80 p-5">
              <div className="flex items-center justify-between"><h2 className="font-display text-[1.625rem] text-cream">Opening hours</h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-light"><span className="size-2 rounded-full bg-live" />{b.isOpen ? 'Open now' : 'Closed now'}</span></div>
              <ul className="mt-4 space-y-1 text-sm">
                {HOURS.map((h) => { const on = h.idx.includes(today); return (
                  <li key={h.days} aria-current={on ? 'true' : undefined} className={`flex justify-between rounded-[2px] px-2 py-2 ${on ? 'bg-gold font-semibold text-ink' : 'text-cream'}`}><span>{h.days}</span><span>{h.hours}</span></li>
                ); })}
              </ul>
              <p className="mt-3 text-xs text-mute">The kitchen takes the last order 30 minutes before closing.</p>
            </div>
            <div className="rounded-[4px] border border-line bg-deep/80 p-5">
              <h2 className="font-display text-[1.625rem] text-cream">Follow the fire</h2>
              <p className="mt-1 text-xs text-blush">New dishes and live music nights go on Instagram first.</p>
              <ul className="mt-4 flex gap-2">
                {site.socials.map((s) => { const I = SOCIAL[s.icon]; return <li key={s.label}><a href={s.href} aria-label={s.label} className="grid size-11 place-items-center rounded-[2px] border border-line hover:border-gold"><I className="size-5" /></a></li>; })}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
