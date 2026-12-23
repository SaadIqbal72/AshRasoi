import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../../(finance)/_components/Gate';
import { canSee } from '../_lib/data';
import { SettingsScreen } from '../_screens/Settings';

export const metadata = { title: 'Settings' };

export default async function Page() {
  const ctx = await staffContext('/dashboard/settings');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Settings" />;
  return <SettingsScreen ctx={ctx} />;
}
