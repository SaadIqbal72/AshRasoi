import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/finance/lib/data';
import { ProfitAndLossScreen } from '@/dashboard/finance/screens/ProfitAndLoss';

export const metadata = { title: 'Profit and loss' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/profit-and-loss');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Profit and loss" />;
  return <ProfitAndLossScreen ctx={ctx} sp={await searchParams} />;
}
