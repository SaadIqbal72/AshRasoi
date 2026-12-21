import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { WelcomeModal } from '@/components/ui/WelcomeModal';
import { getChrome } from '@/lib/data';
import { getGuest } from '@/lib/auth/session';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [c, guest] = await Promise.all([getChrome(), getGuest()]);
  return (
    <>
      <SiteHeader name={c.site.name} tablesFree={c.tablesFree} guest={guest ? { name: guest.name, avatar: guest.avatar } : null} />
      <main id="main">{children}</main>
      <SiteFooter site={c.site} branches={c.branches} />
      <CartDrawer branchName={c.branchName} signedIn={!!guest} />
      <WelcomeModal tablesFree={c.tablesFree} />
    </>
  );
}
