import { staffContext } from '../../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../../_components/Gate';
import { canSee } from '../../_lib/data';
import { SalesReportScreen } from '../../_screens/SalesReport';

export const metadata = { title: 'Sales report' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/sales');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Sales report" />;
  return <SalesReportScreen ctx={ctx} sp={await searchParams} />;
}
