import { headers } from 'next/headers';
import { Crown, LockKey, UserPlus, Users } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TeamScreen } from '@/dashboard/waiter-and-cashier/components/TeamScreen';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { getTeam, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';

export const metadata = { title: 'Team' };

export default async function TeamPage() {
  const ctx = await staffContext('/dashboard/team');
  const canManage = ['owner', 'manager'].includes(ctx.branch.role);
  if (!canManage) {
    return (
      <>
        <TopBar title="Team" sub={ctx.branch.restaurant} who={ctx.who} newOrder={false} />
        <div className="px-5 pt-5 lg:px-6">
          <div className="max-w-xl rounded-[12px] bg-white p-6 ring-1 ring-[#e6e6e9]">
            <LockKey weight="fill" className="size-8 text-[var(--color-base)]" aria-hidden />
            <h2 className="mt-3 font-display text-2xl text-[var(--color-base)]">Only owners and managers</h2>
            <p className="mt-1 text-sm text-[#5f5f66]">Ask your owner or manager to add or change people on the team.</p>
          </div>
        </div>
      </>
    );
  }

  let team, error = null;
  try { team = await getTeam(ctx.branch); } catch (e) { error = e.message; team = { members: [], branches: [], myRole: ctx.branch.role }; }
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') || `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`;
  const m = team.members;
  const count = (r) => m.filter((x) => r.includes(x.role)).length;
  return (
    <>
      <TopBar title="Team" sub={`${m.length} ${m.length === 1 ? 'person' : 'people'} at ${ctx.branch.restaurant}`} who={ctx.who} newOrder={false} />
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={Users} label="On the team" value={m.length} sub={`${count(['owner', 'manager'])} run the place`} />
        <Kpi icon={Crown} label="Owners and managers" value={count(['owner', 'manager'])} sub="Can add and remove people" />
        <Kpi icon={UserPlus} label="Front of house" value={count(['cashier', 'waiter'])} sub="Cashiers and waiters" />
        <Kpi icon={LockKey} label="Staff PIN set" value={m.filter((x) => x.hasPin).length} sub="For the shared till" />
      </div>
      <TeamScreen team={team} signUpLink={`${origin}/dashboard/create-account`} error={error} />
    </>
  );
}
