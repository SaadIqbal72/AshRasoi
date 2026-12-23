import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/stock/components/Gate';
import { canStock } from '@/dashboard/stock/lib/data';
import { InventoryScreen } from '@/dashboard/stock/screens/Inventory';

export const metadata = { title: 'Inventory' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/inventory');
  if (!canStock(ctx.branch.role)) return <NoAccess who={ctx.who} title="Inventory" />;
  return <InventoryScreen ctx={ctx} sp={await searchParams} />;
}
