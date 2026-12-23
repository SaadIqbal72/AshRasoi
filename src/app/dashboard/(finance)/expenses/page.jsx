import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/finance/lib/data';
import { ExpensesScreen } from '@/dashboard/finance/screens/Expenses';

export const metadata = { title: 'Expenses' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/expenses');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Expenses" />;
  return <ExpensesScreen ctx={ctx} sp={await searchParams} />;
}
