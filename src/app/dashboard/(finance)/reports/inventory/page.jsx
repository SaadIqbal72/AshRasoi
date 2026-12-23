import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/finance/lib/data';
import { InventoryReportScreen } from '@/dashboard/finance/screens/InventoryReport';

export const metadata = { title: 'Inventory report' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/inventory');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Inventory report" />;
  return <InventoryReportScreen ctx={ctx} sp={await searchParams} />;
}
