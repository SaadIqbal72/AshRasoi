import { Armchair, ForkKnife, Info, Moped, Confetti } from '@/global/components/icons';
import { BellChat, BellIcon } from '@/global/components/BellChat';
import { Monogram } from '@/website/components/ui/Monogram';
import { getChrome } from '@/website/lib/data';
import { getGuest } from '@/website/lib/auth/session';
import { getBellSession, loadBellHistory } from '@/website/lib/bell-memory';

export const metadata = { title: 'Ask Bell', description: 'Bell books tables, takes food orders and tracks them. Write in English or Urdu.' };

const CAN = [
  { icon: Armchair, title: 'Book a table on any floor', text: 'Tell it the time, guests and the kind of seat' },
  { icon: ForkKnife, title: 'Order food', text: 'Delivery, pickup or ready at your table' },
  { icon: Moped, title: 'Track your order', text: 'Live status, rider name and time' },
  { icon: Confetti, title: 'Plan an event', text: 'Birthdays, dinners and catering' },
];

export const dynamic = 'force-dynamic';

export default async function ChatPage() {
  // the chat so far (the server remembers it, so a refresh shows it again)
  const [{ site }, guest, history] = await Promise.all([getChrome(), getGuest(), getBellSession().then((sid) => loadBellHistory(sid, 60))]);
  return (
    <section className="pt-header relative overflow-hidden">
      <Monogram className="-left-36 top-[360px] hidden size-[560px] lg:block" />
      <div className="site-container relative max-lg:px-0 lg:grid lg:grid-cols-[1fr_760px] lg:gap-16 lg:pb-28 lg:pt-12">
        <div className="hidden space-y-6 lg:block">
          <BellIcon size={64} />
          <h1 className="font-display text-[3.5rem] leading-[1.05] text-cream">Ask Bell,<span className="block italic text-gold-light">it books for you</span></h1>
          <p className="leading-7 text-blush">Bell is our online assistant. Write what you want in your own words, in English or Urdu, and it books tables, takes food orders and tracks them.</p>
          <ul className="space-y-4">
            {CAN.map((c) => <li key={c.title} className="flex gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-[4px] bg-raise text-gold"><c.icon className="size-5" /></span><span><span className="block text-sm font-semibold text-cream">{c.title}</span><span className="block text-xs text-blush">{c.text}</span></span></li>)}
          </ul>
          <p className="flex gap-2 text-xs text-mute"><Info className="size-4 shrink-0" />Bell is a computer assistant. A person from our team checks every booking and order.</p>
        </div>
        <h1 className="sr-only lg:hidden">Ask Bell</h1>
        <BellChat phone={site.phone} signedIn={!!guest} firstName={guest?.name.split(' ')[0]} history={history} />
      </div>
    </section>
  );
}
