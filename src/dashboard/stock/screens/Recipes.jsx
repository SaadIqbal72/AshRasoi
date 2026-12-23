import { ChartPieSlice, ListChecks, Package, Warning } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { SampleNote } from '@/dashboard/stock/components/Gate';
import { RecipeBook } from '@/dashboard/stock/components/Recipes';
import { getRecipes } from '@/dashboard/stock/lib/data';

/** What goes into each dish. The page checks access first. */
export async function RecipesScreen({ ctx }) {
  const d = await getRecipes(ctx.branch.branchId);
  const done = d.dishes.filter((m) => m.lines.length);
  const costed = done.filter((m) => m.cost != null && m.price > 0);
  const share = (m) => (m.cost / m.price) * 100;
  const avg = costed.length ? costed.reduce((t, m) => t + share(m), 0) / costed.length : null;
  const worst = [...costed].sort((a, b) => share(b) - share(a))[0];
  const used = new Set(done.flatMap((m) => m.lines.map((l) => l.item)));
  return (
    <>
      <TopBar title="Recipes" sub={`${done.length} of ${d.dishes.length} dishes have a recipe`} who={ctx.who} newOrder={false} />
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={ListChecks} label="Dishes with a recipe" value={`${done.length} of ${d.dishes.length}`} sub={done.length === d.dishes.length ? 'All done' : `${d.dishes.length - done.length} still to do`} />
          {d.canCost ? <Kpi icon={ChartPieSlice} label="Average food cost" value={avg != null ? `${Math.round(avg)}%` : '—'} sub="Aim for 30% or less" /> : null}
          {d.canCost ? <Kpi icon={Warning} label="Highest food cost" value={worst ? `${Math.round(share(worst))}%` : '—'} sub={worst ? worst.name : 'No recipes yet'} /> : null}
          <Kpi icon={Package} label="Stock items in recipes" value={`${used.size} of ${d.stock.length}`} sub="Sales take these off the shelf" />
        </div>
        <RecipeBook data={d} />
      </div>
    </>
  );
}
