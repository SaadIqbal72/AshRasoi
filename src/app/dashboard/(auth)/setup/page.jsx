import { redirect } from 'next/navigation';
import { Hourglass } from '@phosphor-icons/react/dist/ssr';
import empty from '@/dashboard/auth/assets/scene-empty.jpg';
import phoneHall from '@/dashboard/auth/assets/scene-phall.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { SetupForm } from '@/dashboard/auth/components/AuthForms';
import { Receipt, ReceiptFoot, ReceiptTitle } from '@/dashboard/auth/components/Receipt';
import { signOutAction } from '@/dashboard/auth/lib/actions';
import { getPlaces, getStaffUser } from '@/dashboard/lib/session';
import { roleName } from '@/dashboard/lib/roles';

export const metadata = { title: 'Set up your restaurant' };

export default async function Setup() {
  const user = await getStaffUser();
  if (!user) redirect('/dashboard/sign-in?next=/dashboard/setup');

  // Waiters, cashiers, chefs, riders and managers do not make a restaurant. They wait until an owner adds them.
  if (user.requestedRole !== 'owner') {
    if ((await getPlaces()).length) redirect('/dashboard');
    return (
      <AuthShell scene={empty} phoneScene={phoneHall} title={'Almost on\nthe team'} text="Your restaurant owner adds you, then the dashboard opens for you.">
        <Receipt label="Waiting for the owner">
          <div className="mb-5 grid size-12 place-items-center rounded-full bg-dash-canvas text-dash-red-dark"><Hourglass weight="fill" className="size-6" /></div>
          <ReceiptTitle title="Ask your owner to add you" size="md"
            text={`Your account is ready. You asked to join as ${roleName(user.requestedRole).toLowerCase()}. Give your restaurant owner this email so they can add you to the team.`} />
          <p className="rounded-[10px] bg-dash-canvas px-4 py-3 text-center font-semibold text-dash-ink">{user.email}</p>
          <p className="mt-4 text-sm text-dash-sub">Already added? Refresh this page. It opens the dashboard as soon as you are on the team.</p>
          <ReceiptFoot>
            <form action={signOutAction}><button className="font-semibold text-dash-red-dark hover:underline">Sign out</button></form>
          </ReceiptFoot>
        </Receipt>
      </AuthShell>
    );
  }

  return (
    <AuthShell scene={empty} phoneScene={phoneHall} title={'This will be\nyour floor'} text="We draw it from your number of tables. You can move them later.">
      <Receipt label="Set up your restaurant"><SetupForm name={user.name} /></Receipt>
    </AuthShell>
  );
}
