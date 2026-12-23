import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../../(finance)/_components/Gate';
import { canSee } from '../_lib/data';
import { BranchesScreen } from '../_screens/Branches';

export const metadata = { title: 'Branches' };

export default async function Page() {
  const ctx = await staffContext('/dashboard/branches');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Branches" />;
  return <BranchesScreen ctx={ctx} />;
}
