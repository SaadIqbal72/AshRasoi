import Image from 'next/image';
import { redirect } from 'next/navigation';
import { ArrowRight, CheckCircle, Clock, IdentificationCard } from '@phosphor-icons/react/dist/ssr';
import hallm from '@/dashboard/auth/assets/scene-hallm.jpg';
import phoneHall from '@/dashboard/auth/assets/scene-phall.jpg';
import cHall from '@/dashboard/auth/assets/scene-c_hall.jpg';
import cDesk from '@/dashboard/auth/assets/scene-c_desk.jpg';
import cDeck from '@/dashboard/auth/assets/scene-c_deck.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { chooseBranchAction, signOutAction } from '@/dashboard/auth/lib/actions';
import { getBranch, getPlaces, getStaffUser } from '@/dashboard/lib/session';

export const metadata = { title: 'Choose a branch' };
const PICS = [cHall, cDesk, cDeck];
const ROLE = { owner: 'You are the owner', manager: 'You are the manager', cashier: 'You work the till', waiter: 'You serve the tables', chef: 'You run the kitchen', rider: 'You deliver orders', viewer: 'You can view reports' };

export default async function Branch({ searchParams }) {
  const sp = await searchParams;
  const user = await getStaffUser();
  if (!user) redirect('/dashboard/sign-in?next=/dashboard/branch');
  const places = await getPlaces();
  if (!places.length) redirect('/dashboard/setup');
  const current = await getBranch(places);
  const first = user.name.split(' ')[0];
  return (
    <AuthShell wide scene={hallm} phoneScene={phoneHall} top={
      <form action={signOutAction} className="flex items-center gap-1 text-sm"><span className="text-dash-blush">Not {first}?</span><button className="font-semibold text-white hover:underline">Sign out</button></form>
    }>
      <main id="main" className="flex flex-1 flex-col justify-between gap-10 pt-12 lg:px-6">
        <div>
          <h1 className="text-[2.25rem] font-semibold leading-[2.75rem] tracking-[-0.025em] text-white lg:text-[3rem] lg:leading-[3.25rem]">Where are you working today?</h1>
          <p className="mt-2 text-[1.125rem] leading-7 text-dash-blush">You can switch at any time from the menu.</p>
        </div>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:items-end lg:gap-8">
          {places.map((p, i) => {
            const on = current?.branchId === p.branchId || (!current && i === 0);
            return (
              <li key={p.branchId}>
                <form action={chooseBranchAction} className={`overflow-hidden rounded-[20px] shadow-dash-pop ${on ? 'bg-dash-red text-white' : 'bg-white text-dash-ink'}`}>
                  <input type="hidden" name="branch" value={p.branchId} />
                  <input type="hidden" name="next" value={sp.next ?? ''} />
                  <div className={`relative ${on ? 'h-[200px] lg:h-[240px]' : 'h-[180px] lg:h-[200px]'}`}><Image src={PICS[i % 3]} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 400px, 100vw" className="object-cover" /></div>
                  <div className="space-y-3 p-6">
                    <p className="flex items-center justify-between gap-3 text-[1.5rem] font-semibold leading-8">{p.branch}{on ? <CheckCircle weight="fill" className="size-6" aria-label="Last used" /> : null}</p>
                    {places.some((x) => x.restaurantId !== p.restaurantId) ? <p className={`text-sm ${on ? 'text-dash-blush' : 'text-dash-sub'}`}>{p.restaurant}</p> : null}
                    <p className={`flex items-center gap-2 text-sm ${on ? 'text-white' : 'text-dash-sub'}`}><Clock className="size-[18px]" aria-hidden />{p.hours || (p.isOpen ? 'Open now' : 'Closed now')}</p>
                    <p className={`flex items-center gap-2 text-sm ${on ? 'text-white' : 'text-dash-sub'}`}><IdentificationCard className="size-[18px]" aria-hidden />{ROLE[p.role] ?? p.role}</p>
                    <button className={`mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] font-semibold ${on ? 'bg-white text-dash-red-dark hover:bg-dash-tint' : 'bg-dash-canvas ring-1 ring-dash-line hover:bg-white'}`}>
                      Open {on ? p.branch : ''}{on ? <ArrowRight className="size-5" /> : null}
                    </button>
                  </div>
                </form>
              </li>
            );
          })}
        </ul>
      </main>
    </AuthShell>
  );
}
