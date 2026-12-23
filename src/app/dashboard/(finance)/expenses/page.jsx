import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../_components/Gate';
import { canSee } from '../_lib/data';
import { ExpensesScreen } from '../_screens/Expenses';

export const metadata = { title: 'Expenses' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/expenses');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Expenses" />;
  return <ExpensesScreen ctx={ctx} sp={await searchParams} />;
}
