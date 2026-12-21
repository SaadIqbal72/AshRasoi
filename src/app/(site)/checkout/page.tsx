import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';
import { Steps } from '@/components/checkout/Steps';
import { Monogram } from '@/components/ui/Monogram';
import { getChrome, getSavedAddresses } from '@/lib/data';

export const metadata: Metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const [{ branchName }, addresses] = await Promise.all([getChrome(), getSavedAddresses()]);
  return (
    <section className="pt-header relative overflow-hidden">
      <Monogram className="-left-40 top-[420px] hidden size-[600px] lg:block" />
      <div className="site-container relative pb-20 pt-10 lg:pb-28 lg:pt-14">
        <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[3.5rem]">Almost<span className="block italic text-gold-light">on your table</span></h1>
        <div className="mt-6 mb-10"><Steps at={2} /></div>
        <CheckoutForm addresses={addresses} branchName={branchName} />
      </div>
    </section>
  );
}
