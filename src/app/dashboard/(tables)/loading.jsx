import { PageLoader } from '@/dashboard/components/PageLoader';

/** While a screen in this group loads, the menu stays and the page area shows the loader. */
export default function Loading() {
  return <PageLoader />;
}
