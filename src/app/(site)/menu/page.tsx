import type { Metadata } from 'next';
import { MenuBrowser } from '@/components/menu/MenuBrowser';
import { getMenu } from '@/lib/data';

export const metadata: Metadata = { title: 'Menu', description: 'Order karahi, biryani, kebab and fresh naan for dine in, pickup or delivery.' };

export default async function MenuPage() {
  const { categories, items } = await getMenu();
  return (
    <section className="pt-header bg-fade-left">
      <div className="site-container pb-20 pt-10 lg:pb-28 lg:pt-16"><MenuBrowser categories={categories} items={items} /></div>
    </section>
  );
}
