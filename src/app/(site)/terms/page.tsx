import type { Metadata } from 'next';
import { TextPage } from '@/components/content/TextPage';

export const metadata: Metadata = { title: 'Terms' };

export default function Terms() {
  return (
    <TextPage title="Simple terms" italic="for good dinners" updated="21 December 2026">
      <h2>Orders</h2>
      <p>You can cancel an order until the kitchen starts cooking it. Prices include the menu price; tax and the delivery fee show before you place the order.</p>
      <h2>Table bookings</h2>
      <p>We hold a booked table for 15 minutes after the booking time. After that it may go to a guest who is waiting. Booking a table is free.</p>
      <h2>Discount codes</h2>
      <p>One code per order. Codes do not work on delivery fees or tax.</p>
      <h2>Events</h2>
      <p>Event prices are confirmed in writing by our events team. A deposit may be needed to hold a date.</p>
    </TextPage>
  );
}
