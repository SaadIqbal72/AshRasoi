import { SiteHeader } from '@/components/layout/SiteHeader';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { WelcomeModal } from '@/components/ui/WelcomeModal';
import { getChrome } from '@/lib/data';
import { getGuest } from '@/lib/auth/session';

/** Full-screen moments (order placed, table booked, message sent): header, no footer. */
export default async function BareLayout({ children }: { children: React.ReactNode }) {
  const [c, guest] = await Promise.all([getChrome(), getGuest()]);
  return (
    <>
      <SiteHeader name={c.site.name} tablesFree={c.tablesFree} overlay guest={guest ? { name: guest.name, avatar: guest.avatar } : null} />
      <main id="main">{children}</main>
      <CartDrawer branchName={c.branchName} signedIn={!!guest} />
      <WelcomeModal tablesFree={c.tablesFree} />
    </>
  );
}
