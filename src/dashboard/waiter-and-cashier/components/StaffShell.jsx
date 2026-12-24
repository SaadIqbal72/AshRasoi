import { cookies } from 'next/headers';
import { SideNav } from './SideNav';
import { BranchProvider } from './BranchChip';
import { NavProvider } from './NavState';
import { NAV_SLIM, NAV_WIDE } from '@/dashboard/waiter-and-cashier/lib/nav-size';
import { getLive, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';

/** Menu on the left and the white working area, as in Figma. Used by every staff screen's layout. */
export async function StaffShell({ next, children }) {
  const { branch, places, user, who } = await staffContext(next);
  const me = { name: who, email: user.email ?? '', photo: user.photo ?? null };
  const collapsed = (await cookies()).get('dash-nav')?.value === 'slim';
  let liveCount = 0;
  try { liveCount = (await getLive(branch.branchId)).orders.filter((o) => ['new', 'accepted', 'cooking', 'ready'].includes(o.status)).length; } catch { /* menu still works */ }
  return (
    <div data-dash-shell className="min-h-dvh bg-[#f5f5f6] text-[#1f1f1f]" style={{ '--dash-nav': `${collapsed ? NAV_SLIM : NAV_WIDE}px` }}>
      <NavProvider collapsed={collapsed}>
        <SideNav liveCount={liveCount} me={me} />
        <BranchProvider value={{ restaurant: branch.restaurant, branch: branch.branch, multi: places.length > 1 }}>
          <div className="dash-page transition-[padding] duration-300 ease-[cubic-bezier(.22,1,.36,1)] lg:pl-[var(--dash-nav)]">{children}</div>
        </BranchProvider>
      </NavProvider>
    </div>
  );
}
