import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthScreen } from '@/components/auth/AuthScreen';
import { SignInForm } from '@/components/auth/AuthForms';
import { getGuest } from '@/lib/auth/session';

export const metadata: Metadata = { title: 'Sign in' };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  if (await getGuest()) redirect('/account');
  const sp = await searchParams;
  return (
    <AuthScreen image="/images/pages/sign-in.jpg" imageMobile="/images/pages/sign-in-mobile.jpg" title="Dinner is" italic="almost ready" text={sp.next === '/checkout' ? 'Sign in to place your order. Your dishes are kept.' : sp.next === '/chat' ? 'Sign in so Bell can book and order for you.' : sp.next?.startsWith('/live-tables') ? 'Sign in to reserve your table. We keep your choice.' : sp.next === '/rider' ? 'Riders, sign in to see your deliveries.' : 'Sign in to order faster and see your bookings.'}>
      <SignInForm next={sp.next} notice={sp.error === 'google' ? 'Google sign in is not switched on yet. Use your email for now.' : sp.error === 'link' ? 'That link did not work or is too old. Please try again.' : undefined} />
    </AuthScreen>
  );
}
