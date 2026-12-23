import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/finance/lib/data';
import { EmployeeReportScreen } from '@/dashboard/finance/screens/EmployeeReport';

export const metadata = { title: 'Employee report' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/employees');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Employee report" />;
  return <EmployeeReportScreen ctx={ctx} sp={await searchParams} />;
}
