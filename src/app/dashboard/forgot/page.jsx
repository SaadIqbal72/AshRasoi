import deck from '../_assets/scene-deck.jpg';
import phoneBooth from '../_assets/scene-pbooth.jpg';
import { AuthShell } from '../_components/AuthShell';
import { ForgotForm } from '../_components/AuthForms';
import { Receipt } from '../_components/Receipt';

export const metadata = { title: 'Forgot password' };

export default function Forgot() {
  return (
    <AuthShell scene={deck} phoneScene={phoneBooth} title={'It happens to\neveryone'} text="You will be back in two minutes.">
      <Receipt label="Forgot password"><ForgotForm /></Receipt>
    </AuthShell>
  );
}
