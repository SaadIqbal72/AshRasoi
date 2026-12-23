import { redirect } from 'next/navigation';
import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { canSee } from '@/dashboard/business/lib/data';
import { HomeScreen } from '@/dashboard/business/screens/Home';

export const metadata = { title: 'Dashboard' };

/** The owner's and manager's first screen. Everyone else starts on the live floor, as before. */
export default async function Page() {
  const ctx = await staffContext('/dashboard');
  if (!canSee(ctx.branch.role)) redirect('/dashboard/live-tables');
  return <HomeScreen ctx={ctx} />;
}
