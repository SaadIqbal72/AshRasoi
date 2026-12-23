import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/finance/lib/data';
import { AnalyticsScreen } from '@/dashboard/finance/screens/Analytics';

export const metadata = { title: 'Analytics' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/analytics');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Analytics" />;
  return <AnalyticsScreen ctx={ctx} sp={await searchParams} />;
}
