import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../_components/Gate';
import { canSee } from '../_lib/data';
import { AnalyticsScreen } from '../_screens/Analytics';

export const metadata = { title: 'Analytics' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/analytics');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Analytics" />;
  return <AnalyticsScreen ctx={ctx} sp={await searchParams} />;
}
