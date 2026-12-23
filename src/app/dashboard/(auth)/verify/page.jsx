import { redirect } from 'next/navigation';
import desk from '@/dashboard/auth/assets/scene-desk.jpg';
import phoneDesk from '@/dashboard/auth/assets/scene-pdesk.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { CodeForm } from '@/dashboard/auth/components/AuthForms';
import { Receipt } from '@/dashboard/auth/components/Receipt';
import { isSupabase } from '@/dashboard/lib/mode';
import { isEmail } from '@/dashboard/lib/validate';

export const metadata = { title: 'Enter the code' };

export default async function Verify({ searchParams }) {
  const email = String((await searchParams).email ?? '');
  if (!isEmail(email)) redirect('/dashboard/create-account');
  return (
    <AuthShell scene={desk} phoneScene={phoneDesk} title={'One quick check\nat the door'} text="So nobody else can walk into your restaurant.">
      <Receipt label="Enter the code"><CodeForm email={email} sample={!isSupabase()} /></Receipt>
    </AuthShell>
  );
}
