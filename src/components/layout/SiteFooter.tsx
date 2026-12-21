import Link from 'next/link';
import { FacebookLogo, InstagramLogo, TiktokLogo, WhatsappLogo } from '@phosphor-icons/react/ssr';
import { Logo } from '@/components/ui/Logo';
import type { Branch, SiteInfo } from '@/types/domain';
import { NAV } from './nav';

const ICONS = { instagram: InstagramLogo, facebook: FacebookLogo, tiktok: TiktokLogo, whatsapp: WhatsappLogo };

export function SiteFooter({ site, branches }: { site: SiteInfo; branches: Branch[] }) {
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
                <li key={s.label}><a href={s.href} aria-label={s.label} className="grid size-11 place-items-center rounded-[2px] border border-line hover:border-gold"><I className="size-5" /></a></li>
              ); })}
            </ul>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h2 className="text-[0.75rem] font-semibold uppercase tracking-[0.1em] text-gold">{c.title}</h2>
              <ul className="mt-4 space-y-3.5">
                {c.links.map((l) => <li key={l.label}><Link href={l.href} className="text-sm text-blush hover:text-cream">{l.label}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-2 border-t border-line pt-6 text-sm text-mute md:flex-row md:justify-between">
          <div className="flex gap-6"><span>© {new Date().getFullYear()} {site.name}</span><Link href="/privacy">Privacy Policy</Link><Link href="/terms">Terms</Link></div>
          <span>Website by RestoraOS</span>
        </div>
      </div>
    </footer>
  );
}
