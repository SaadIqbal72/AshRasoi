import booth from '@/dashboard/auth/assets/scene-booth.jpg';
import phoneBooth from '@/dashboard/auth/assets/scene-pbooth.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { CreateAccountForm } from '@/dashboard/auth/components/AuthForms';
import { Receipt } from '@/dashboard/auth/components/Receipt';
import { isSupabase } from '@/dashboard/lib/mode';

export const metadata = { title: 'Create account' };

export default function CreateAccount() {
  return (
    <AuthShell scene={booth} phoneScene={phoneBooth} title={'Set up tonight,\nserve tomorrow'} text="Add your menu, print the table cards and take the first order.">
      <Receipt label="Create account"><CreateAccountForm sample={!isSupabase()} /></Receipt>
    </AuthShell>
  );
}
