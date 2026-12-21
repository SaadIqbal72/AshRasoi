import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/ui/Logo';
import { RiderConsole } from '@/components/rider/RiderConsole';
import { getGuest } from '@/lib/auth/session';
import { riderOrders } from '@/lib/data/tracking';

export const metadata: Metadata = { title: 'Rider', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** The rider app. Open it on the rider's phone, sign in, take an order and start the trip. */
export default async function RiderPage() {
  const guest = await getGuest();
  if (!guest) redirect('/sign-in?next=/rider');
  let orders: Awaited<ReturnType<typeof riderOrders>> = [], error: string | null = null;
  try { orders = await riderOrders(guest.email); } catch { error = 'We could not load the orders. Check the internet and pull to refresh.'; }
  return (
    <div className="min-h-dvh bg-base">
      <div className="mx-auto max-w-md px-5 pb-16 pt-6">
        <Logo name="Ash Rasoi" />
        <div className="mt-8">
          {error ? <p role="alert" className="text-sm text-rose">{error}</p> : null}
          <RiderConsole orders={orders} name={guest.name} sample={process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase'} />
        </div>
      </div>
    </div>
  );
}
