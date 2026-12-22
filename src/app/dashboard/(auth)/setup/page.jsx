import { redirect } from 'next/navigation';
import empty from '../_assets/scene-empty.jpg';
import phoneHall from '../_assets/scene-phall.jpg';
import { AuthShell } from '../_components/AuthShell';
import { SetupForm } from '../_components/AuthForms';
import { Receipt } from '../_components/Receipt';
import { getStaffUser } from '../../_lib/session';

export const metadata = { title: 'Set up your restaurant' };

export default async function Setup() {
  const user = await getStaffUser();
  if (!user) redirect('/dashboard/sign-in?next=/dashboard/setup');
  return (
    <AuthShell scene={empty} phoneScene={phoneHall} title={'This will be\nyour floor'} text="We draw it from your number of tables. You can move them later.">
      <Receipt label="Set up your restaurant"><SetupForm name={user.name} /></Receipt>
    </AuthShell>
  );
}
