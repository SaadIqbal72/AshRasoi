import Link from 'next/link';
import { DoubleCaretRight, FacebookLogo, InstagramLogo, TiktokLogo, WhatsappLogo } from '@/global/components/icons';
import { Logo } from '@/global/components/Logo';
import { NAV } from './nav';

const ICONS = { instagram: InstagramLogo, facebook: FacebookLogo, tiktok: TiktokLogo, whatsapp: WhatsappLogo };

export function SiteFooter({ site, branches }) {
  const cols = [
    { title: 'Explore', links: NAV.map((n) => ({ label: n.label, href: n.href })) },
    { title: 'Order', links: [{ label: 'Order online', href: '/menu' }, { label: 'Track my order', href: '/track' }, { label: 'Book a table', href: '/live-tables' }, { label: 'My account', href: '/account' }] },
    { title: 'Contact', links: [{ label: site.phone, href: `tel:${site.phone.replace(/\s/g, '')}` }, { label: site.email, href: `mailto:${site.email}` }, ...branches.slice(0, 2).map((b) => ({ label: `${b.name}, Lahore`, href: '/contact' }))] },
  ];
  return (
    <footer className="bg-footer pt-[4.5rem] pb-10 lg:pt-[7.5rem]">
      <div className="site-container">
        <div className="grid gap-10 lg:grid-cols-[400px_1fr_1fr_220px]">
          <div className="space-y-6">
            <Logo name={site.name} large />
            <p className="max-w-[300px] text-sm leading-6 text-blush">{site.tagline}</p>
            <ul className="flex gap-2">
              {site.socials.map((s) => { const I = ICONS[s.icon]; return (
                <li key={s.label}><a href={s.href} aria-label={s.label} className="grid size-12 place-items-center rounded-full border border-line text-cream transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:bg-gold hover:text-ink"><I className="size-6" /></a></li>
              ); })}
            </ul>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h2 className="text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-gold">{c.title}</h2>
              <ul className="mt-4 space-y-3.5">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href} className="group inline-flex items-center text-sm text-blush transition-colors duration-300 hover:text-gold-light">
                      <DoubleCaretRight aria-hidden className="mr-1 size-4 shrink-0 text-gold/70 transition-all duration-300 group-hover:translate-x-1 group-hover:text-gold-light" />
                      <span className="transition-transform duration-300 group-hover:translate-x-1">{l.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-3 border-t border-line pt-6 text-sm text-mute md:flex-row md:items-center md:justify-between">
          <span>© {new Date().getFullYear()} {site.name}. All rights reserved.</span>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-6 gap-y-2">
            {[['Privacy Policy', '/privacy'], ['Terms and Conditions', '/terms']].map(([l, h]) => (
              <Link key={h} href={h} className="transition-colors duration-300 hover:text-gold-light">{l}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
