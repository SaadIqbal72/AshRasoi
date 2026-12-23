import { ChatCircleDots, Star, TrendUp, Warning } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { DishTable, HowBellSays, LatestComments, RatingButtons } from '@/dashboard/ai/components/Ratings';
import { DAYS, TABS } from '@/dashboard/ai/lib/options';
import { NoAccess, SampleNote } from '@/dashboard/ai/components/Gate';
import { canEdit, canSee, getRatings } from '@/dashboard/ai/lib/data';

export const metadata = { title: 'Meal ratings' };

export default async function MealRatings({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/ai/ratings');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} />;
  const days = DAYS.includes(Number(sp.days)) ? Number(sp.days) : 30;
  const tab = TABS.some(([id]) => id === sp.tab) ? sp.tab : 'best';
  const d = await getRatings(ctx.branch.branchId, days);
  const k = d.kpi;
  return (
    <>
      <TopBar title="Meal ratings" sub="Bell collects them and tells guests what to try" who={ctx.who} newOrder={false}>
        <RatingButtons days={days} dishes={d.dishes} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={Star} label="Average rating" value={k.avg == null ? '—' : `${Number(k.avg).toFixed(1)} of 5`} sub={`${Number(k.count).toLocaleString('en-PK')} ratings, ${k.dishes} dishes`} />
          <Kpi icon={ChatCircleDots} label="New today" value={k.today} sub={`After ${k.paidToday} paid bills`} />
          <Kpi icon={Warning} label="Low ratings" value={k.low} sub="2 stars or less. You were told at once" />
          <Kpi icon={TrendUp} label="Guests who answer" value={k.answerRate == null ? '—' : `${k.answerRate}%`} sub="Of paid bills, when Bell asks" />
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <DishTable key={`${tab}-${days}`} dishes={d.dishes} tab={tab} days={days} canEdit={canEdit(ctx.branch.role)} />
          <div className="space-y-5"><HowBellSays dishes={d.dishes} /><LatestComments comments={d.comments} /></div>
        </div>
      </div>
    </>
  );
}
