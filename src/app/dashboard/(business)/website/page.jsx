import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/business/lib/data';
import { WebsiteScreen } from '@/dashboard/business/screens/Website';

export const metadata = { title: 'Website' };

export default async function Page() {
  const ctx = await staffContext('/dashboard/website');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Website" />;
  return <WebsiteScreen ctx={ctx} />;
}
