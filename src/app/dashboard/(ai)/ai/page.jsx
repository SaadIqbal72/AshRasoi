import { CalendarCheck, ChatsCircle, Confetti, Headset } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { Channels, Hero, LatestWork, OverviewButtons, Skills } from '@/dashboard/ai/components/Overview';
import { NoAccess, SampleNote } from '@/dashboard/ai/components/Gate';
import { canEdit, canSee, getOverview } from '@/dashboard/ai/lib/data';

export const metadata = { title: 'Bell, your AI agent' };

export default async function BellOverview() {
  const ctx = await staffContext('/dashboard/ai');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} />;
  const d = await getOverview(ctx.branch.branchId);
  const k = d.kpi, edit = canEdit(ctx.branch.role);
  return (
    <>
      <TopBar title="Bell, your AI agent" sub="Answers guests and takes bookings, day and night" who={ctx.who} newOrder={false}>
        <OverviewButtons paused={d.settings.paused} canEdit={edit} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <Hero kpi={k} live={d.live} paused={d.settings.paused} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={ChatsCircle} label="Chats today" value={k.chats} sub={`${k.whatsapp} came from WhatsApp`} />
          <Kpi icon={CalendarCheck} label="Tables booked" value={k.booked} sub={`${k.bookedTonight} of them for tonight`} />
          <Kpi icon={Confetti} label="Event requests" value={k.events} sub="Quotations sent" />
          <Kpi icon={Headset} label="Handed to staff" value={k.handed} sub={k.chats ? `${Math.round((k.handed / k.chats) * 100)}% of all chats` : 'None yet'} />
        </div>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_370px]">
          <Skills skills={d.settings.skills} counts={d.skillCounts} canEdit={edit} />
          <Channels channels={d.channels} />
        </div>
        <LatestWork rows={d.latest} />
      </div>
    </>
  );
}
