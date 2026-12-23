import { AddressBook, Coins, ShoppingCart, Warning } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { SampleNote } from '@/dashboard/stock/components/Gate';
import { AddSupplierButton, SupplierBoard } from '@/dashboard/stock/components/Suppliers';
import { getPurchasing } from '@/dashboard/stock/lib/data';

/** The people this branch buys stock from. The page checks access first. */
export async function SuppliersScreen({ ctx, canBuy }) {
  const d = await getPurchasing(ctx.branch.branchId);
  const month = new Date().toLocaleDateString('en-US', { month: 'long', timeZone: 'Asia/Karachi' });
  const spent = d.suppliers.reduce((s, x) => s + x.spent, 0);
  const loose = d.stock.filter((i) => !i.supplierId).length;
  const low = d.stock.filter((i) => i.par > 0 && i.onHand <= i.par).length;
  return (
    <>
      <TopBar title="Suppliers" sub={`${d.suppliers.length} ${d.suppliers.length === 1 ? 'supplier' : 'suppliers'}`} who={ctx.who} newOrder={false}>
        {canBuy ? <AddSupplierButton /> : null}
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={AddressBook} label="Suppliers" value={d.suppliers.length} sub={`${d.suppliers.filter((s) => s.items).length} with items linked`} />
          <Kpi icon={Coins} label={`Bought in ${month}`} value={rs(spent)} sub="Received from suppliers" />
          <Kpi icon={ShoppingCart} label="Orders on the way" value={d.open} sub={d.open ? `${rs(d.dueValue)} to receive` : 'Nothing ordered'} />
          <Kpi icon={Warning} label="Items with no supplier" value={loose} sub={low ? `${low} items running low` : 'Stock looks fine'} />
        </div>
        <SupplierBoard data={d} canBuy={canBuy} />
      </div>
    </>
  );
}
