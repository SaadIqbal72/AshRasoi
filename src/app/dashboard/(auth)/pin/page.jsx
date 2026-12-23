import { redirect } from 'next/navigation';
import { Desktop } from '@phosphor-icons/react/dist/ssr';
import kitchen from '@/dashboard/auth/assets/scene-kitchen.jpg';
import phoneKitchen from '@/dashboard/auth/assets/scene-pkitchen.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { StaffPin } from '@/dashboard/auth/components/StaffPin';
import { isSupabase } from '@/dashboard/lib/mode';
import { getBranch, getBranchStaff, getPlaces, getStaffUser } from '@/dashboard/lib/session';

export const metadata = { title: 'Staff PIN' };

/** A shared till: a manager signs the device in once, then staff switch with their PIN. */
export default async function Pin() {
  if (!(await getStaffUser())) redirect('/dashboard/sign-in?next=/dashboard/pin&till=1');
  const places = await getPlaces();
  if (!places.length) redirect('/dashboard/setup');
  const branch = await getBranch(places);
  if (!branch) redirect('/dashboard/branch?next=/dashboard/pin');
  const staff = await getBranchStaff(branch.branchId);
  return (
    <AuthShell wide scene={kitchen} phoneScene={phoneKitchen} top={<span className="flex items-center gap-2 text-sm font-medium text-white"><Desktop className="size-[18px]" aria-hidden />{branch.branch}</span>}>
      <main id="main" className="flex flex-1 flex-col gap-10 pt-10">
        {staff.length ? <StaffPin staff={staff} branch={branch.branch} sample={!isSupabase()} /> : (
          <p className="max-w-lg rounded-[10px] bg-white p-6 text-dash-ink">Nobody is on the team at {branch.branch} yet. Add your staff in Team, then they can use their PIN here.</p>
        )}
        <div className="mt-auto hidden lg:block">
          <h2 className="text-[3.75rem] font-semibold leading-[4rem] tracking-[-0.025em] text-white">Who is working?</h2>
          <p className="mt-4 text-[1.125rem] leading-7 text-dash-blush">Pull your ticket from the rail, then enter your PIN.</p>
        </div>
      </main>
    </AuthShell>
  );
}
