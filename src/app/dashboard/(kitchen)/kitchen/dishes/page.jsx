import { TopBar } from '../../../(waiter-and-cashier)/_components/TopBar';
import { getLive, getTillMenu, staffContext } from '../../../(waiter-and-cashier)/_lib/data';
import { DishTotals } from '../../_components/DishTotals';
import { SoldOut } from '../../_components/SoldOut';
import { dishTotals } from '../../_lib/kitchen';

export const metadata = { title: 'Dishes and sold out' };

/** What to cook in total right now, and which dishes are sold out. */
export default async function KitchenDishesPage() {
  const ctx = await staffContext('/dashboard/kitchen/dishes');
  const [live, menu] = await Promise.all([getLive(ctx.branch.branchId), getTillMenu(ctx.branch.branchId)]);
  const totals = dishTotals(live.orders);
  const out = menu.items.filter((m) => !m.available).length;
  return (
    <>
      <TopBar title="Dishes and sold out" sub={`${totals.reduce((x, d) => x + d.qty, 0)} dishes to cook, ${out} sold out`} who={ctx.who} newOrder={false} />
      <div className="grid gap-5 p-5 lg:p-6 2xl:grid-cols-[1fr_420px]">
        <DishTotals totals={totals} />
        <SoldOut menu={menu} />
      </div>
    </>
  );
}
