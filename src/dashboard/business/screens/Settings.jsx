import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { SampleNote } from '@/dashboard/finance/components/Gate';
import { DiscountCodes, RestaurantForm, SetupLinks } from '@/dashboard/business/components/Settings';
import { getSettings } from '@/dashboard/business/lib/data';

/** The restaurant's details, charges and discount codes. The page checks access first. */
export async function SettingsScreen({ ctx }) {
  const d = await getSettings(ctx.branch.branchId);
  return (
    <>
      <TopBar title="Settings" sub={`${d.restaurant.name} · every branch`} who={ctx.who} newOrder={false} />
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <RestaurantForm key={JSON.stringify(d.restaurant)} data={d} />
          <div className="space-y-5">
            <DiscountCodes codes={d.codes} />
            <SetupLinks counts={d.counts} />
          </div>
        </div>
      </div>
    </>
  );
}
