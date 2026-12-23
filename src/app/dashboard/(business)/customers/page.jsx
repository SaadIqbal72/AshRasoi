import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../../(finance)/_components/Gate';
import { canSee } from '../_lib/data';
import { CustomersScreen } from '../_screens/Customers';

export const metadata = { title: 'Customers' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/customers');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Customers" />;
  return <CustomersScreen ctx={ctx} sp={await searchParams} />;
}
