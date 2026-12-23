import { SiteHeader } from '@/website/components/layout/SiteHeader';
import { SiteFooter } from '@/website/components/layout/SiteFooter';
import { CartDrawer } from '@/website/components/cart/CartDrawer';
import { WelcomeModal } from '@/website/components/ui/WelcomeModal';
import { ScrollReveal } from '@/website/components/ui/ScrollReveal';
import { getChrome } from '@/website/lib/data';
import { getGuest } from '@/website/lib/auth/session';

export default async function SiteLayout({ children }) {
  const [c, guest] = await Promise.all([getChrome(), getGuest()]);
  return (
    <>
      <SiteHeader name={c.site.name} tablesFree={c.tablesFree} />
      <main id="main">{children}</main>
      <SiteFooter site={c.site} branches={c.branches} />
      <CartDrawer branchName={c.branchName} signedIn={!!guest} />
      <WelcomeModal tablesFree={c.tablesFree} />
      <ScrollReveal />
    </>
  );
}
