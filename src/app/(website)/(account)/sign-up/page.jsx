import { AuthScreen } from '@/website/components/auth/AuthScreen';
import { SignUpForm } from '@/website/components/auth/AuthForms';

export const metadata = { title: 'Create an account' };

export default async function SignUp({ searchParams }) {
  const { next } = await searchParams;
  return (
    <AuthScreen image="/images/pages/sign-up.jpg" imageMobile="/images/pages/sign-up-mobile.jpg" title="Your table," italic="remembered" text="One account for orders, bookings and the table you love.">
      <SignUpForm next={next} />
    </AuthScreen>
  );
}
