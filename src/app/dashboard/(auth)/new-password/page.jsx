import desk from '../_assets/scene-desk.jpg';
import phoneDesk from '../_assets/scene-pdesk.jpg';
import { AuthShell } from '../_components/AuthShell';
import { NewPasswordForm } from '../_components/AuthForms';
import { Receipt } from '../_components/Receipt';
import { getStaffUser } from '../../_lib/session';

export const metadata = { title: 'New password' };

export default async function NewPassword() {
  const user = await getStaffUser();
  return (
    <AuthShell scene={desk} phoneScene={phoneDesk} title={'Time for a\nnew key'} text="Choose something your team cannot guess.">
      <Receipt label="Make a new password"><NewPasswordForm email={user?.email} /></Receipt>
    </AuthShell>
  );
}
