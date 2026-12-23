import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../_components/Gate';
import { canBuy } from '../_lib/data';
import { SuppliersScreen } from '../_screens/Suppliers';

export const metadata = { title: 'Suppliers' };

export default async function Page() {
  const ctx = await staffContext('/dashboard/suppliers');
  if (!canBuy(ctx.branch.role)) return <NoAccess who={ctx.who} title="Suppliers" boss />;
  return <SuppliersScreen ctx={ctx} canBuy />;
}
