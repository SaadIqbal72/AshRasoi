import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/finance/lib/data';
import { SalesReportScreen } from '@/dashboard/finance/screens/SalesReport';

export const metadata = { title: 'Sales report' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/sales');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Sales report" />;
  return <SalesReportScreen ctx={ctx} sp={await searchParams} />;
}
