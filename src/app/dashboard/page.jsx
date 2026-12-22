import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowsLeftRight, CheckCircle, Hash, SignOut } from '@phosphor-icons/react/dist/ssr';
import { Brand } from './_components/Brand';
import { signOutAction, switchPersonAction } from './_lib/actions';
import { getBranch, getOperator, getPlaces, getStaffUser } from './_lib/session';

export const metadata = { title: 'Dashboard' };

/** Signed in. The real dashboard screens come next; this page proves who and where you are. */
export default async function DashboardHome({ searchParams }) {
  const sp = await searchParams;
  const user = await getStaffUser();
  if (!user) redirect('/dashboard/sign-in');
  const places = await getPlaces();
  if (!places.length) redirect('/dashboard/setup');
  const branch = await getBranch(places);
  if (!branch) redirect('/dashboard/branch');
  const op = await getOperator();
  return (
    <div className="min-h-dvh bg-dash-canvas">
      <header className="flex items-center justify-between gap-4 bg-dash-red-dark px-6 py-4">
        <Brand size={32} />
        <form action={signOutAction}><button className="inline-flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm font-semibold text-white hover:bg-white/10"><SignOut className="size-5" />Sign out</button></form>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-6 py-12">
        {sp.welcome ? <p role="status" className="mb-6 flex items-center gap-3 rounded-[10px] bg-dash-green-tint px-4 py-3 text-sm font-medium text-dash-green"><CheckCircle weight="fill" className="size-5" />{branch.restaurant} is ready, with its tables and a QR code for each.</p> : null}
        <h1 className="text-[2.25rem] font-semibold leading-10 tracking-[-0.02em]">Hi {(op?.name ?? user.name).split(' ')[0]}</h1>
        <p className="mt-2 text-dash-sub">You are signed in at <strong className="text-dash-ink">{branch.restaurant}, {branch.branch}</strong>{op ? ` as ${op.name} (${op.role})` : ''}.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {places.length > 1 ? <Link href="/dashboard/branch" className="flex items-center gap-3 rounded-[12px] bg-white p-4 font-semibold ring-1 ring-dash-line hover:ring-dash-ink"><ArrowsLeftRight className="size-5 text-dash-red" />Switch branch</Link> : null}
          <form action={switchPersonAction}><button className="flex w-full items-center gap-3 rounded-[12px] bg-white p-4 text-left font-semibold ring-1 ring-dash-line hover:ring-dash-ink"><Hash className="size-5 text-dash-red" />{op ? 'Switch person' : 'Use staff PIN'}</button></form>
        </div>
        <p className="mt-10 rounded-[12px] border border-dashed border-dash-edge p-6 text-sm text-dash-sub">The dashboard screens (live tables, orders, kitchen and more) are built next, one flow at a time.</p>
      </main>
    </div>
  );
}
