import { redirect } from 'next/navigation';
import { staffContext } from '../(waiter-and-cashier)/_lib/data';
import { canSee } from './_lib/data';
import { HomeScreen } from './_screens/Home';

export const metadata = { title: 'Dashboard' };

/** The owner's and manager's first screen. Everyone else starts on the live floor, as before. */
export default async function Page() {
  const ctx = await staffContext('/dashboard');
  if (!canSee(ctx.branch.role)) redirect('/dashboard/live-tables');
  return <HomeScreen ctx={ctx} />;
}
