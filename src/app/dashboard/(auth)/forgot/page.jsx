import deck from '@/dashboard/auth/assets/scene-deck.jpg';
import phoneBooth from '@/dashboard/auth/assets/scene-pbooth.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { ForgotForm } from '@/dashboard/auth/components/AuthForms';
import { Receipt } from '@/dashboard/auth/components/Receipt';

export const metadata = { title: 'Forgot password' };

export default function Forgot() {
  return (
    <AuthShell scene={deck} phoneScene={phoneBooth} title={'It happens to\neveryone'} text="You will be back in two minutes.">
      <Receipt label="Forgot password"><ForgotForm /></Receipt>
    </AuthShell>
  );
}
