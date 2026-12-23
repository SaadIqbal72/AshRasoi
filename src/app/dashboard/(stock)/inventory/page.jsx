import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../_components/Gate';
import { canStock } from '../_lib/data';
import { InventoryScreen } from '../_screens/Inventory';

export const metadata = { title: 'Inventory' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/inventory');
  if (!canStock(ctx.branch.role)) return <NoAccess who={ctx.who} title="Inventory" />;
  return <InventoryScreen ctx={ctx} sp={await searchParams} />;
}
