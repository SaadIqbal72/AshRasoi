'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Backspace } from '@/global/components/icons';
import { pinAction } from '@/dashboard/auth/lib/actions';
import { Note } from '@/dashboard/components/Field';
import { ReceiptHead } from './Receipt';

const ROLE = { owner: 'Owner', manager: 'Manager', cashier: 'Cashier', waiter: 'Waiter', chef: 'Chef', rider: 'Rider' };
const initials = (n) => n.split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();

/** One order ticket on the kitchen rail. The picked one is red and pulled down a little. */
function Ticket({ person, on, onPick }) {
  return (
    <button type="button" onClick={onPick} aria-pressed={on} className={`group w-[220px] shrink-0 text-left transition-transform sm:w-[240px] ${on ? 'translate-y-4' : 'hover:translate-y-1'}`}>
      <span className={`block px-5 pb-3 pt-6 ${on ? 'bg-dash-red text-white' : 'bg-white text-dash-ink'}`}>
        <span className="flex items-center gap-3">
          <span className={`grid size-11 place-items-center rounded-full text-[1rem] font-semibold ${on ? 'bg-white text-dash-red-dark' : 'bg-dash-red text-white'}`}>{initials(person.name)}</span>
          <span className="min-w-0"><span className="block truncate font-semibold">{person.name}</span><span className={`block text-sm ${on ? 'text-dash-blush' : 'text-dash-sub'}`}>{ROLE[person.role] ?? person.role}</span></span>
        </span>
        <span className="dash-cut mt-3 block" style={{ '--cut': on ? 'var(--color-dash-blush)' : undefined }} />
        <span className="mt-3 flex justify-between text-xs"><span className={`font-medium ${on ? 'text-white' : 'text-dash-sub'}`}>{person.station || (person.hasPin ? 'All areas' : 'No PIN yet')}</span><span className={`font-semibold ${on ? 'text-white' : 'text-dash-red-dark'}`}>{on ? 'Selected' : 'Tap'}</span></span>
      </span>
      <span aria-hidden className="dash-teeth block" style={{ '--paper': on ? 'var(--color-dash-red)' : '#fff' }} />
    </button>
  );
}

export function StaffPin({ staff, branch, sample }) {
  const router = useRouter();
  const [who, setWho] = useState(staff[0] ?? null);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [shake, setShake] = useState(0);

  const check = useCallback(async (full) => {
    setBusy(true); setErr('');
    const r = await pinAction(who.userId, full);
    if (r.ok) { router.push('/dashboard'); router.refresh(); return; }
    setErr(r.error); setPin(''); setShake((n) => n + 1); setBusy(false);
  }, [who, router]);

  const press = useCallback((k) => {
    if (busy || !who) return;
    setErr('');
    if (k === 'del') return setPin((p) => p.slice(0, -1));
    if (pin.length >= 4) return;
    const n = pin + k;
    setPin(n);
    if (n.length === 4) check(n);
  }, [busy, who, check, pin]);

  // number keys on a real keyboard work too
  useEffect(() => {
    const on = (e) => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [press]);

  const pick = (p) => { setWho(p); setPin(''); setErr(''); };
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_480px] lg:items-start">
      <div className="min-w-0">
        <div className="relative">
          <div aria-hidden className="h-3.5 rounded-full border border-white bg-dash-ash" />
          <div className="-mt-1 flex gap-4 overflow-x-auto pb-6 [scrollbar-width:none]" role="group" aria-label="Who is working">
            {staff.map((p) => <Ticket key={p.userId} person={p} on={who?.userId === p.userId} onPick={() => pick(p)} />)}
          </div>
        </div>
        {sample ? <p className="mt-2 max-w-xl rounded-[10px] bg-black/40 px-4 py-3 text-sm text-dash-blush">Sample PINs: Ayesha 2580, Hamza 1357, Sana 2468. Faisal has no PIN yet.</p> : null}
      </div>
      {who ? (
        <div className="relative w-full max-w-[480px] justify-self-center pt-2.5">
          <div aria-hidden className="absolute inset-x-0 top-0 z-10 flex h-5 items-center justify-center rounded-[10px] border border-dash-coal bg-dash-char"><span className="h-1 w-[calc(100%-36px)] rounded-full bg-dash-ink" /></div>
          <section aria-label={`PIN for ${who.name}`} className="dash-print mx-[12px] sm:mx-[20px]">
            <div className="bg-white px-6 pb-6 pt-8 sm:px-10">
              <ReceiptHead left={who.name} right={ROLE[who.role] ?? who.role} />
              <div className="text-center"><h1 className="text-[1.875rem] font-semibold leading-9 tracking-[-0.02em]">Hi {who.name.split(' ')[0]}</h1><p className="mt-1 text-dash-sub">Enter your 4 digit PIN</p></div>
              <div key={shake} className={`mt-6 flex justify-center gap-3 ${shake ? 'dash-shake' : ''}`} aria-live="polite" aria-label={`${pin.length} of 4 digits`}>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={`grid size-12 place-items-center rounded-[10px] ${i < pin.length ? 'bg-white ring-2 ring-dash-ink' : i === pin.length ? 'bg-dash-canvas ring-2 ring-dash-red' : 'bg-dash-canvas ring-1 ring-dash-line'}`}>{i < pin.length ? <span className="size-3.5 rounded-full bg-dash-red" /> : null}</span>
                ))}
              </div>
              {err ? <div className="mt-5"><Note>{err}</Note></div> : <div className="h-5" />}
              <div className="mx-auto grid max-w-[360px] grid-cols-3 gap-3">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) => k === '' ? <span key="empty" /> : (
                  <button key={k} type="button" onClick={() => press(k)} disabled={busy} aria-label={k === 'del' ? 'Delete' : k} className="grid h-16 place-items-center rounded-[10px] bg-dash-canvas text-[1.5rem] font-semibold ring-1 ring-dash-line transition-colors hover:bg-white active:bg-dash-line disabled:opacity-60 sm:h-[72px]">
                    {k === 'del' ? <Backspace className="size-6" /> : k}
                  </button>
                ))}
              </div>
              <div className="mt-6"><div className="dash-cut" /></div>
              <div className="mt-5 flex justify-between text-sm font-semibold">
                <button type="button" onClick={() => setErr(`Ask your manager at ${branch} to reset your PIN.`)} className="text-dash-red-dark">I forgot my PIN</button>
                <Link href="/dashboard/sign-in" className="transition-colors hover:text-gold">Use email</Link>
              </div>
            </div>
            <div aria-hidden className="dash-teeth" />
          </section>
        </div>
      ) : null}
    </div>
  );
}
