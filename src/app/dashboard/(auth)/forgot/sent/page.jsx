import Link from 'next/link';
import { ArrowLeft, EnvelopeOpen } from '@phosphor-icons/react/dist/ssr';
import booth from '@/dashboard/auth/assets/scene-booth.jpg';
import phoneBooth from '@/dashboard/auth/assets/scene-pbooth.jpg';
import { AuthShell } from '@/dashboard/auth/components/AuthShell';
import { ResendReset } from '@/dashboard/auth/components/AuthForms';
import { Receipt, ReceiptFoot, ReceiptHead } from '@/dashboard/auth/components/Receipt';
import { isEmail } from '@/dashboard/lib/validate';

export const metadata = { title: 'Check your email' };

const MAIL = { 'gmail.com': 'https://mail.google.com', 'yahoo.com': 'https://mail.yahoo.com', 'outlook.com': 'https://outlook.live.com/mail', 'hotmail.com': 'https://outlook.live.com/mail', 'live.com': 'https://outlook.live.com/mail', 'icloud.com': 'https://www.icloud.com/mail' };

export default async function Sent({ searchParams }) {
  const email = String((await searchParams).email ?? '');
  const ok = isEmail(email);
  const inbox = MAIL[email.split('@')[1]?.toLowerCase()] ?? 'mailto:';
  return (
    <AuthShell scene={booth} phoneScene={phoneBooth} title={'The link is\non its way'} text="Open it on this device and you are back inside.">
      <Receipt label="Check your email">
        <ReceiptHead left="Sent to" right={ok ? email : 'your email'} />
        <div className="mx-auto grid size-[88px] place-items-center rounded-full bg-dash-tint"><EnvelopeOpen className="size-11 text-dash-red" aria-hidden /></div>
        <div className="mt-6 text-center"><h1 className="text-[1.875rem] font-semibold leading-9 tracking-[-0.02em]">Check your email</h1><p className="mt-2 text-dash-sub">The link works for 30 minutes. Nothing there? Look in the spam folder.</p></div>
        <div className="mt-6 space-y-3">
          <a href={inbox} target={inbox.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="inline-flex h-12 w-full items-center justify-center rounded-[10px] bg-dash-red font-semibold text-white hover:bg-dash-red-dark">Open email app</a>
          {ok ? <ResendReset email={email} /> : null}
        </div>
        <ReceiptFoot><Link href="/dashboard/sign-in" className="inline-flex items-center gap-2 font-semibold text-dash-red-dark hover:underline"><ArrowLeft className="size-[18px]" />Back to sign in</Link></ReceiptFoot>
      </Receipt>
    </AuthShell>
  );
}
