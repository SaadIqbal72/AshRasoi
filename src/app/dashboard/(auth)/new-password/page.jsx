import desk from '@/dashboard/auth/assets/scene-desk.jpg';
import phoneDesk from '@/dashboard/auth/assets/scene-pdesk.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { NewPasswordForm } from '@/dashboard/auth/components/AuthForms';
import { Receipt } from '@/dashboard/auth/components/Receipt';
import { getStaffUser } from '@/dashboard/lib/session';

export const metadata = { title: 'New password' };

export default async function NewPassword() {
  const user = await getStaffUser();
  return (
    <AuthShell scene={desk} phoneScene={phoneDesk} title={'Time for a\nnew key'} text="Choose something your team cannot guess.">
      <Receipt label="Make a new password"><NewPasswordForm email={user?.email} /></Receipt>
    </AuthShell>
  );
}
