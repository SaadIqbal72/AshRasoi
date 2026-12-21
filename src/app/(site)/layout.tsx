import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { CartDrawer } from '@/components/cart/CartDrawer';
import { getChrome } from '@/lib/data';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const c = await getChrome();
  return (
    <>
      <SiteHeader name={c.site.name} tablesFree={c.tablesFree} />
      <main id="main">{children}</main>
      <SiteFooter site={c.site} branches={c.branches} />
      <CartDrawer branchName={c.branchName} />
    </>
  );
}
