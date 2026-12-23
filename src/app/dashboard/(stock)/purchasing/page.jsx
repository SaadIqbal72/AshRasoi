import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../_components/Gate';
import { canBuy } from '../_lib/data';
import { PurchasingScreen } from '../_screens/Purchasing';

export const metadata = { title: 'Purchasing' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/purchasing');
  if (!canBuy(ctx.branch.role)) return <NoAccess boss who={ctx.who} title="Purchasing" />;
  return <PurchasingScreen ctx={ctx} sp={await searchParams} />;
}
