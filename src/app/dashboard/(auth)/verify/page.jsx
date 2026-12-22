import { redirect } from 'next/navigation';
import desk from '../_assets/scene-desk.jpg';
import phoneDesk from '../_assets/scene-pdesk.jpg';
import { AuthShell } from '../_components/AuthShell';
import { CodeForm } from '../_components/AuthForms';
import { Receipt } from '../_components/Receipt';
import { isSupabase } from '../../_lib/mode';
import { isEmail } from '../../_lib/validate';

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
