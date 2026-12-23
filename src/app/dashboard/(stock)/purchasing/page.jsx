import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/stock/components/Gate';
import { canBuy } from '@/dashboard/stock/lib/data';
import { PurchasingScreen } from '@/dashboard/stock/screens/Purchasing';

export const metadata = { title: 'Purchasing' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/purchasing');
  if (!canBuy(ctx.branch.role)) return <NoAccess boss who={ctx.who} title="Purchasing" />;
  return <PurchasingScreen ctx={ctx} sp={await searchParams} />;
}
