import { AuthScreen } from '@/website/components/auth/AuthScreen';
import { NewPasswordForm } from '@/website/components/auth/AuthForms';

export const metadata = { title: 'New password' };

export default function NewPassword() {
  return (
    <AuthScreen image="/images/pages/sign-in.jpg" imageMobile="/images/pages/sign-in-mobile.jpg" title="A fresh start," italic="same table" text="Pick a new password and you are back in.">
      <NewPasswordForm />
    </AuthScreen>
  );
}
