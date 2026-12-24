import { SiteHeader } from '@/website/components/layout/SiteHeader';
import { CartDrawer } from '@/website/components/cart/CartDrawer';
import { WelcomeModal } from '@/website/components/ui/WelcomeModal';
import { getChrome } from '@/website/lib/data';
import { getGuest } from '@/website/lib/auth/session';

/** Full-screen moments (order placed, table booked, message sent): header, no footer. */
export default async function BareLayout({ children }) {
  const [c, guest] = await Promise.all([getChrome(), getGuest()]);
  return (
    <>
      <SiteHeader name={c.site.name} tablesFree={c.tablesFree} overlay guest={guest ? { name: guest.name, avatar: guest.avatar ?? null } : null} />
      <main id="main">{children}</main>
      <CartDrawer branchName={c.branchName} signedIn={!!guest} />
      <WelcomeModal tablesFree={c.tablesFree} />
    </>
  );
}
