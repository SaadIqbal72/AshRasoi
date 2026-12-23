import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/stock/components/Gate';
import { canStock } from '@/dashboard/stock/lib/data';
import { RecipesScreen } from '@/dashboard/stock/screens/Recipes';

export const metadata = { title: 'Recipes' };

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/recipes');
  if (!canStock(ctx.branch.role)) return <NoAccess who={ctx.who} title="Recipes" />;
  return <RecipesScreen ctx={ctx} sp={await searchParams} />;
}
