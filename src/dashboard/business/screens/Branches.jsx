import { Armchair, Money, Storefront, UsersThree } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { SampleNote } from '@/dashboard/finance/components/Gate';
import { AddBranchButton, BranchBoard } from '@/dashboard/business/components/Branches';
import { getBranches } from '@/dashboard/business/lib/data';

/** Every branch side by side. The page checks access first; only the owner may add or change one. */
export async function BranchesScreen({ ctx }) {
  const d = await getBranches(ctx.branch.branchId);
  const sum = (k) => d.branches.reduce((s, b) => s + b[k], 0);
  const open = d.branches.filter((b) => b.open).length;
  return (
    <>
      <TopBar title="Branches" sub={`${d.branches.length} ${d.branches.length === 1 ? 'branch' : 'branches'} · ${open} open`} who={ctx.who} newOrder={false}>
        {d.canEdit ? <AddBranchButton /> : null}
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={Money} label="Sales today, all branches" value={rs(sum('today'))} sub={`${sum('ordersToday')} orders`} />
          <Kpi icon={Storefront} label="Last 30 days" value={rs(sum('month'))} sub={`${sum('ordersMonth').toLocaleString('en-PK')} orders`} />
          <Kpi icon={Armchair} label="Tables in use" value={`${sum('busy')} of ${sum('tables')}`} sub="Right now, every branch" />
          <Kpi icon={UsersThree} label="On shift" value={sum('onShift')} sub={`${sum('staff')} staff in all`} />
        </div>
        <BranchBoard data={d} />
        {!d.canEdit ? <p className="text-xs text-[#8e8e95]">Only the owner can add or change a branch.</p> : null}
      </div>
    </>
  );
}
