import { staffContext } from '../../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../../_components/Gate';
import { canSee } from '../../_lib/data';
import { ProductsScreen } from '../../_screens/Products';

export const metadata = { title: 'Product performance' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/products');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Product performance" />;
  return <ProductsScreen ctx={ctx} sp={await searchParams} />;
}
