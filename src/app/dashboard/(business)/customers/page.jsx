import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/business/lib/data';
import { CustomersScreen } from '@/dashboard/business/screens/Customers';

export const metadata = { title: 'Customers' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/customers');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Customers" />;
  return <CustomersScreen ctx={ctx} sp={await searchParams} />;
}
