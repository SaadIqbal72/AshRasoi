import Link from 'next/link';
import { ArrowRight, Check } from '@phosphor-icons/react/dist/ssr';
import deck from '@/dashboard/auth/assets/scene-deck.jpg';
import phoneBooth from '@/dashboard/auth/assets/scene-pbooth.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { Now } from '@/dashboard/auth/components/AuthForms';
import { Receipt, ReceiptHead } from '@/dashboard/auth/components/Receipt';
import { getStaffUser } from '@/dashboard/lib/session';

export const metadata = { title: 'Password changed' };

export default async function PasswordChanged() {
  const user = await getStaffUser();
  return (
    <AuthShell scene={deck} phoneScene={phoneBooth} title={'Your table\nis ready'} text="Everything is where you left it.">
      <Receipt label="Password changed">
        <ReceiptHead left="RestoraOS" right={<Now />} />
        <div className="py-2"><div className="mx-auto grid size-[104px] place-items-center rounded-full bg-dash-green-tint ring-2 ring-dash-green"><Check className="size-12 text-dash-green" aria-hidden /></div></div>
        <div className="mt-6 text-center"><h1 className="text-[1.875rem] font-semibold leading-9 tracking-[-0.02em]">Password changed</h1><p className="mt-2 text-dash-sub">Use the new one from now on.</p></div>
        <dl className="mt-6 space-y-2 text-sm">
          {user?.email ? <div className="flex justify-between gap-4"><dt className="text-dash-sub">Account</dt><dd className="font-medium">{user.email}</dd></div> : null}
          <div className="flex justify-between gap-4"><dt className="text-dash-sub">Other devices</dt><dd className="font-medium">Signed out</dd></div>
        </dl>
        <Link href={user ? '/dashboard' : '/dashboard/sign-in'} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] bg-dash-red font-semibold text-white hover:bg-dash-red-dark">{user ? 'Go to the dashboard' : 'Sign in'}<ArrowRight className="size-5" /></Link>
      </Receipt>
    </AuthShell>
  );
}
