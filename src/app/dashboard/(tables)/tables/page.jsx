import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { NoAccess } from '@/dashboard/finance/components/Gate';
import { canSee } from '@/dashboard/tables/lib/data';
import { TablesQrScreen } from '@/dashboard/tables/screens/TablesQr';

export const metadata = { title: 'Tables and QR' };
export const dynamic = 'force-dynamic';

export default async function Page({ searchParams }) {
  const ctx = await staffContext('/dashboard/tables');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} title="Tables and QR" />;
  return <TablesQrScreen ctx={ctx} sp={await searchParams} />;
}
