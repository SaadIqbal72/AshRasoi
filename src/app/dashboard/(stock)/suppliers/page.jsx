import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/stock/components/Gate';
import { canBuy } from '@/dashboard/stock/lib/data';
import { SuppliersScreen } from '@/dashboard/stock/screens/Suppliers';

export const metadata = { title: 'Suppliers' };

export default async function Page() {
  const ctx = await staffContext('/dashboard/suppliers');
  if (!canBuy(ctx.branch.role)) return <NoAccess who={ctx.who} title="Suppliers" boss />;
  return <SuppliersScreen ctx={ctx} canBuy />;
}
