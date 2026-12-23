import { FileText, Receipt, ShoppingCart, Warning } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { SampleNote } from '@/dashboard/stock/components/Gate';
import { PurchasingBoard, PurchasingButtons } from '@/dashboard/stock/components/Purchasing';
import { getPurchasing } from '@/dashboard/stock/lib/data';

/** Buying stock: suggested orders, purchase orders and suppliers. The page checks access first. */
export async function PurchasingScreen({ ctx }) {
  const d = await getPurchasing(ctx.branch.branchId);
  const low = d.stock.filter((s) => s.par > 0 && s.onHand <= s.par).length;
  const month = new Date().toLocaleDateString('en-US', { month: 'long', timeZone: 'Asia/Karachi' });
  return (
    <>
      <TopBar title="Purchasing" sub={`${d.open} on the way · ${rs(d.spentMonth)} received in ${month}`} who={ctx.who} newOrder={false}>
        <PurchasingButtons />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={ShoppingCart} label="On the way" value={d.open} sub={d.open ? `${rs(d.dueValue)} to receive` : 'Nothing ordered'} />
          <Kpi icon={Receipt} label={`Received in ${month}`} value={rs(d.spentMonth)} sub="From purchase orders" />
          <Kpi icon={Warning} label="Running low" value={low} sub={low ? 'Ready to order below' : 'Stock looks fine'} />
          <Kpi icon={FileText} label="Drafts" value={d.drafts} sub={d.drafts ? 'Not sent yet' : 'None waiting'} />
        </div>
        <PurchasingBoard data={d} restaurant={ctx.branch.restaurant} />
      </div>
    </>
  );
}
