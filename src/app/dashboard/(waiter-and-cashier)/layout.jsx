import { SideNav } from './_components/SideNav';
import { staffContext, getLive } from './_lib/data';

/** Waiter and cashier screens: Ash Rasoi colours in the menu, white working area as in Figma. */
export default async function WaiterCashierLayout({ children }) {
  const { branch, places } = await staffContext();
  let liveCount = 0;
  try { liveCount = (await getLive(branch.branchId)).orders.filter((o) => ['new', 'accepted', 'cooking', 'ready'].includes(o.status)).length; } catch { /* menu still works */ }
  return (
    <div className="min-h-dvh bg-[#f5f5f6] text-[#1f1f1f]">
      <SideNav restaurant={branch.restaurant} branch={branch.branch} liveCount={liveCount} multi={places.length > 1} />
      <div className="lg:pl-[232px]">{children}</div>
    </div>
  );
}
