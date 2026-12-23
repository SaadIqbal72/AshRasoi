import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../_components/Gate';
import { canStock } from '../_lib/data';
import { MenuScreen } from '../_screens/Menu';

export const metadata = { title: 'Menu' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/menu');
  if (!canStock(ctx.branch.role)) return <NoAccess who={ctx.who} title="Menu" />;
  return <MenuScreen ctx={ctx} sp={await searchParams} />;
}
