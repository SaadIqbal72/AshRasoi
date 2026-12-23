import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/business/lib/data';
import { SettingsScreen } from '@/dashboard/business/screens/Settings';

export const metadata = { title: 'Settings' };

export default async function Page() {
  const ctx = await staffContext('/dashboard/settings');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Settings" />;
  return <SettingsScreen ctx={ctx} />;
}
