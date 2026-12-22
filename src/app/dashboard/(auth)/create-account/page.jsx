import booth from '../_assets/scene-booth.jpg';
import phoneBooth from '../_assets/scene-pbooth.jpg';
import { AuthShell } from '../_components/AuthShell';
import { CreateAccountForm } from '../_components/AuthForms';
import { Receipt } from '../_components/Receipt';
import { isSupabase } from '../../_lib/mode';

export const metadata = { title: 'Create account' };

export default function CreateAccount() {
  return (
    <AuthShell scene={booth} phoneScene={phoneBooth} title={'Set up tonight,\nserve tomorrow'} text="Add your menu, print the table cards and take the first order.">
      <Receipt label="Create account"><CreateAccountForm sample={!isSupabase()} /></Receipt>
    </AuthShell>
  );
}
