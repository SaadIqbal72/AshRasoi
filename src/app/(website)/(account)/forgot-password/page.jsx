import { AuthScreen } from '@/website/components/auth/AuthScreen';
import { ResetForm } from '@/website/components/auth/AuthForms';

export const metadata = { title: 'Forgot password' };

export default function Forgot() {
  return (
    <AuthScreen image="/images/pages/sign-in.jpg" imageMobile="/images/pages/sign-in-mobile.jpg" title="It happens" italic="to everyone" text="We send you a link to set a new password.">
      <ResetForm />
    </AuthScreen>
  );
}
