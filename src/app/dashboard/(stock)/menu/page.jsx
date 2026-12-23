import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/stock/components/Gate';
import { canStock } from '@/dashboard/stock/lib/data';
import { MenuScreen } from '@/dashboard/stock/screens/Menu';

export const metadata = { title: 'Menu' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/menu');
  if (!canStock(ctx.branch.role)) return <NoAccess who={ctx.who} title="Menu" />;
  return <MenuScreen ctx={ctx} sp={await searchParams} />;
}
