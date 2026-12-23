import { staffContext } from '../../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../../_components/Gate';
import { canSee } from '../../_lib/data';
import { InventoryReportScreen } from '../../_screens/InventoryReport';

export const metadata = { title: 'Inventory report' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/inventory');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Inventory report" />;
  return <InventoryReportScreen ctx={ctx} sp={await searchParams} />;
}
