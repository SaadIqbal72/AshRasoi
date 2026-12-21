import type { Metadata } from 'next';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { NewPasswordForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = { title: 'New password' };

export default function NewPassword() {
  return (
    <AuthScreen image="/images/pages/sign-in.jpg" imageMobile="/images/pages/sign-in-mobile.jpg" title="A fresh start," italic="same table" text="Pick a new password and you are back in.">
      <NewPasswordForm />
    </AuthScreen>
  );
}
