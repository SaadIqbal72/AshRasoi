import { ChartLineUp, Coins, ForkKnife, Percent } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { SampleNote } from '@/dashboard/stock/components/Gate';
import { AddDishButton, CategoriesButton, MenuBoard } from '@/dashboard/stock/components/Menu';
import { getMenuAdmin } from '@/dashboard/stock/lib/data';

/** Every dish the restaurant sells. The page checks access first. */
export async function MenuScreen({ ctx }) {
  const d = await getMenuAdmin(ctx.branch.branchId);
  const off = d.items.filter((m) => !m.available).length;
  const costed = d.items.filter((m) => m.cost != null && m.price > 0);
  const share = costed.length ? (costed.reduce((t, m) => t + m.cost, 0) / costed.reduce((t, m) => t + m.price, 0)) * 100 : null;
  const best = [...d.items].sort((a, b) => b.sold - a.sold)[0];
  const prices = d.items.map((m) => m.price);
  const avg = prices.length ? prices.reduce((t, x) => t + x, 0) / prices.length : 0;
  return (
    <>
      <TopBar title="Menu" sub={`${d.items.length} dishes in ${d.categories.length} categories${off ? `, ${off} sold out` : ''}`} who={ctx.who} newOrder={false}>
        {d.canEdit ? <><CategoriesButton /><AddDishButton /></> : null}
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={ForkKnife} label="Dishes on the menu" value={d.items.length - off} sub={off ? `${off} sold out right now` : 'All can be ordered'} />
          <Kpi icon={ChartLineUp} label="Best seller, 30 days" value={best?.sold ? best.name : '—'} sub={best?.sold ? `${best.sold} sold at this branch` : 'No sales yet'} />
          <Kpi icon={Coins} label="Average price" value={rs(avg)} sub={prices.length ? `From ${rs(Math.min(...prices))} to ${rs(Math.max(...prices))}` : 'No dishes yet'} />
          {d.canEdit
            ? <Kpi icon={Percent} label="Food cost" value={share != null ? `${Math.round(share)}%` : '—'} sub={costed.length ? `Across ${costed.length} dishes with a recipe` : 'Add recipes to see it'} />
            : <Kpi icon={Percent} label="With choices" value={d.items.filter((m) => m.groups.length).length} sub="Dishes with sizes or extras" />}
        </div>
        <MenuBoard data={d} />
      </div>
    </>
  );
}
