import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import hall from '../_assets/scene-hall.jpg';
import phoneHall from '../_assets/scene-phall.jpg';
import { AuthShell } from '../_components/AuthShell';
import { SignInForm } from '../_components/AuthForms';
import { Receipt } from '../_components/Receipt';
import { isSupabase } from '../../_lib/mode';
import { getStaffUser } from '../../_lib/session';
import { safeNext } from '../../_lib/validate';

export const metadata = { title: 'Sign in' };

export default async function SignIn({ searchParams }) {
  const sp = await searchParams;
  const next = safeNext(sp.next, '');
  if (await getStaffUser()) redirect(next || '/dashboard');
  let place = null;
  try { place = JSON.parse((await cookies()).get('dash-last-place')?.value ?? 'null'); } catch { /* ignore */ }
  return (
    <AuthShell scene={hall} phoneScene={phoneHall} title={'Dinner service\nis on'} text="Every table, order and bill is one sign in away.">
      <Receipt label="Sign in"><SignInForm place={place} next={next} sample={!isSupabase()} linkError={sp.error === 'link'} till={sp.till === '1'} /></Receipt>
    </AuthShell>
  );
}
