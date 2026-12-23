import { staffContext } from '../../(waiter-and-cashier)/_lib/data';
import { NoAccess } from '../_components/Gate';
import { canStock } from '../_lib/data';
import { RecipesScreen } from '../_screens/Recipes';

export const metadata = { title: 'Recipes' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/recipes');
  if (!canStock(ctx.branch.role)) return <NoAccess who={ctx.who} title="Recipes" />;
  return <RecipesScreen ctx={ctx} sp={await searchParams} />;
}
