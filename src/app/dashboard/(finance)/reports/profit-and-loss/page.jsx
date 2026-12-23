import { staffContext } from '../../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../../_components/Gate';
import { canSee } from '../../_lib/data';
import { ProfitAndLossScreen } from '../../_screens/ProfitAndLoss';

export const metadata = { title: 'Profit and loss' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/reports/profit-and-loss');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Profit and loss" />;
  return <ProfitAndLossScreen ctx={ctx} sp={await searchParams} />;
}
