import { staffContext } from '../../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../../_components/Gate';
import { canSee } from '../../_lib/data';
import { EmployeeReportScreen } from '../../_screens/EmployeeReport';

export const metadata = { title: 'Employee report' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/employees');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Employee report" />;
  return <EmployeeReportScreen ctx={ctx} sp={await searchParams} />;
}
