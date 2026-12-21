import type { Metadata } from 'next';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { SignUpForm } from '@/components/auth/AuthForms';

export const metadata: Metadata = { title: 'Create an account' };

export default function SignUp() {
  return (
    <AuthScreen image="/images/pages/sign-up.jpg" imageMobile="/images/pages/sign-up-mobile.jpg" title="Your table," italic="remembered" text="One account for orders, bookings and the table you love.">
      <SignUpForm />
    </AuthScreen>
  );
}
