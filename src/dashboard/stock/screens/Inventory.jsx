import { ClipboardText, Coins, Trash, Warning } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { SampleNote } from '@/dashboard/stock/components/Gate';
import { InventoryButtons, StockBoard } from '@/dashboard/stock/components/Inventory';
import { canBuy, getStock } from '@/dashboard/stock/lib/data';

const when = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Karachi' }) : null);
const daysAgo = (iso) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400_000) : null);

/** What is on the shelf at this branch. The page checks access first. */
export async function InventoryScreen({ ctx }) {
  const d = await getStock(ctx.branch.branchId);
  const ago = daysAgo(d.lastCount);
  return (
    <>
      <TopBar title="Inventory" sub={d.items.length ? `${d.items.length} items · ${d.lastCount ? `last counted ${when(d.lastCount)}` : 'not counted yet'}` : 'Your stock list'} who={ctx.who} newOrder={false}>
        {d.items.length ? <InventoryButtons /> : null}
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        {d.items.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {d.canCost ? <Kpi dark icon={Coins} label="Stock on the shelf" value={rs(d.value)} sub="At what you paid" /> : null}
            <Kpi dark={!d.canCost} icon={Warning} label="Low or out" value={d.items.filter((i) => i.onHand <= 0 || (i.par > 0 && i.onHand <= i.par)).length} sub={d.out ? `${d.out} out of stock` : 'Nothing is out'} />
            {d.canCost ? <Kpi icon={Trash} label="Wasted, 7 days" value={rs(d.wastedWeek)} sub="Spoiled, cooked wrong, left over" /> : null}
            <Kpi icon={ClipboardText} label="Last count" value={ago == null ? 'Never' : ago === 0 ? 'Today' : ago === 1 ? 'Yesterday' : `${ago} days ago`} sub={ago == null || ago > 7 ? 'Count once a week to stay right' : 'Up to date'} />
          </div>
        ) : null}
        <StockBoard data={d} canBuy={canBuy(ctx.branch.role)} />
      </div>
    </>
  );
}
