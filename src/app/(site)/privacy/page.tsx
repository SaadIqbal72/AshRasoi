import type { Metadata } from 'next';
import { TextPage } from '@/components/content/TextPage';

export const metadata: Metadata = { title: 'Privacy Policy' };

export default function Privacy() {
  return (
    <TextPage title="Your details," italic="kept to the kitchen" updated="21 December 2026">
      <p>We collect only what we need to cook and deliver your food or keep your table: your name, phone number, email, delivery address and what you ordered or booked.</p>
      <h2>How we use it</h2>
      <p>We use your phone number to send order and booking updates, and to call you if something goes wrong. We never sell your details or share them with anyone except the rider who brings your order.</p>
      <h2>Payments</h2>
      <p>Online payments go through a secure payment company. We never see or keep your card number.</p>
      <h2>The live map</h2>
      <p>The live table map shows guests as simple figures. It never shows names, faces or bills.</p>
      <h2>Your choices</h2>
      <p>You can change your details on the My account page, or write to us and we delete your account and its history.</p>
    </TextPage>
  );
}
