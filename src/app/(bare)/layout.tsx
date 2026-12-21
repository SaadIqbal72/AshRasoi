import { SiteHeader } from '@/components/layout/SiteHeader';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { getChrome } from '@/lib/data';

/** Full-screen moments (order placed, table booked, message sent): header, no footer. */
export default async function BareLayout({ children }: { children: React.ReactNode }) {
  const c = await getChrome();
  return (
    <>
      <SiteHeader name={c.site.name} tablesFree={c.tablesFree} overlay />
      <main id="main">{children}</main>
      <CartDrawer branchName={c.branchName} />
    </>
  );
}
