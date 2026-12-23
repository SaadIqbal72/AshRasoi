import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/business/lib/data';
import { BranchesScreen } from '@/dashboard/business/screens/Branches';

export const metadata = { title: 'Branches' };

export default async function Page() {
  const ctx = await staffContext('/dashboard/branches');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Branches" />;
  return <BranchesScreen ctx={ctx} />;
}
