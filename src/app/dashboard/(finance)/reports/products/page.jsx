import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/finance/lib/data';
import { ProductsScreen } from '@/dashboard/finance/screens/Products';

export const metadata = { title: 'Product performance' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/products');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Product performance" />;
  return <ProductsScreen ctx={ctx} sp={await searchParams} />;
}
