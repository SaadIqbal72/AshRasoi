import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { SampleNote } from '@/dashboard/finance/components/Gate';
import { WebsiteEditor } from '@/dashboard/business/components/Website';
import { getWebsite } from '@/dashboard/business/lib/data';

const when = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });

/** The words on the website: home slides, About, Events and Gallery. Owners and managers; the page checks access first. */
export async function WebsiteScreen({ ctx }) {
  const d = await getWebsite(ctx.branch.restaurantId);
  return (
    <>
      <TopBar title="Website" sub={d.updatedAt ? `Pages last changed ${when(d.updatedAt)}` : 'The words on your website'} who={ctx.who} newOrder={false} />
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <WebsiteEditor data={d} />
      </div>
    </>
  );
}
