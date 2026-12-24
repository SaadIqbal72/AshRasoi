'use client';
import Link from 'next/link';
import { useActionState, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Briefcase, Cake, Clock, Coffee, EnvelopeSimple, ForkKnife, Hamburger, Hash, LockKey, LockSimple, PaperPlaneTilt, Phone, Storefront } from '@/global/components/icons';
import { forgotAction, newPasswordAction, resendCodeAction, resendResetAction, setupAction, signInAction, signUpAction, verifyCodeAction } from '@/dashboard/auth/lib/actions';
import { formatPhone, passwordStrength } from '@/dashboard/lib/validate';
import { Button, Checkbox, Field, Note, SelectField, Steps } from '@/dashboard/components/Field';
import { ROLES } from '@/dashboard/lib/roles';
import { ReceiptFoot, ReceiptHead, ReceiptTitle } from './Receipt';

/** "7:51 PM", ticking, so the receipt looks freshly printed. */
export function Now() {
  const [t, setT] = useState('');
  useEffect(() => {
    const tick = () => setT(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }));
    tick();
    const i = setInterval(tick, 20_000);
    return () => clearInterval(i);
  }, []);
  return <span suppressHydrationWarning>{t}</span>;
}

const linkRed = 'font-semibold text-dash-red-dark';

// ---------- Sign in (and the wrong password state)
export function SignInForm({ place, next, sample, linkError, till }) {
  const [s, act, pending] = useActionState(signInAction, null);
  const f = s?.fields ?? {};
  return (
    <form action={act} noValidate className={s?.wrong ? 'dash-shake' : ''}>
      <ReceiptHead left={place ?? 'RestoraOS'} right={<Now />} />
      <ReceiptTitle title="Welcome back" text="Sign in to see your tables, orders and team." />
      {linkError ? <Note>That link is too old or was used already. Sign in, or ask for a new one.</Note> : null}
      {till && !s ? <Note tone="grey">A manager signs this till in once. After that, staff use their PIN.</Note> : null}
      {s?.error ? <Note>{s.error}</Note> : null}
      {sample ? <Note tone="grey">Sample mode: any email, password <strong>ashrasoi</strong>.</Note> : null}
      <input type="hidden" name="next" value={next ?? ''} />
      <div className="space-y-4">
        <Field label="Email or phone" name="login" icon={EnvelopeSimple} autoComplete="username" defaultValue={s?.values?.login ?? ''} error={f.login} placeholder="you@restaurant.com" autoFocus />
        <Field label="Password" name="password" icon={LockSimple} password autoComplete="current-password" error={f.password} placeholder="Your password" />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <Checkbox name="keep" label="Keep me signed in" defaultChecked={s?.values?.keep ?? true} />
          <Link href="/dashboard/forgot" className={`text-sm ${linkRed}`}>Forgot password?</Link>
        </div>
      </div>
      <div className="mt-6 space-y-3">
        <Button pending={pending} icon={ArrowRight} disabled={s?.locked}>{s?.wrong ? 'Try again' : 'Sign in'}</Button>
        <Link href="/dashboard/pin" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-[10px] border border-dash-edge bg-white text-[1rem] font-semibold hover:bg-dash-canvas"><Hash className="size-5" />Use my staff PIN</Link>
      </div>
      <ReceiptFoot>{s?.wrong ? <><span className="text-dash-sub">In a hurry?</span><Link href="/dashboard/pin" className={linkRed}>Use my staff PIN</Link></> : <><span className="text-dash-sub">New restaurant?</span><Link href="/dashboard/create-account" className={linkRed}>Create an account</Link></>}</ReceiptFoot>
    </form>
  );
}

// ---------- Create account, step 1
export function CreateAccountForm({ sample }) {
  const [s, act, pending] = useActionState(signUpAction, null);
  const f = s?.fields ?? {}, v = s?.values ?? {};
  const [phone, setPhone] = useState(v.phone ?? '');
  const [pw, setPw] = useState('');
  const st = passwordStrength(pw);
  return (
    <form action={act} noValidate>
      <ReceiptTitle title="Create your account" text="Owners set up the restaurant. Team members join once the owner adds them." size="md" />
      {s?.error ? <Note>{s.error}{/already/.test(s.error) ? <> <Link href="/dashboard/sign-in" className="underline">Sign in</Link></> : null}</Note> : null}
      {sample ? <Note tone="grey">Sample mode: nothing is saved, any code works on the next step.</Note> : null}
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="First name" name="first" autoComplete="given-name" defaultValue={v.first} error={f.first} placeholder="Amna" autoFocus />
          <Field label="Last name" name="last" autoComplete="family-name" defaultValue={v.last} error={f.last} placeholder="Siddiqui" />
        </div>
        <SelectField label="Your role" name="role" icon={Briefcase} defaultValue={v.role ?? 'owner'} error={f.role} options={ROLES.map(([id, name, what]) => [id, `${name}, ${what.toLowerCase()}`])} />
        <Field label="Email" name="email" type="email" icon={EnvelopeSimple} autoComplete="email" defaultValue={v.email} error={f.email} placeholder="you@restaurant.com" />
        <Field label="Phone" name="phone" type="tel" inputMode="numeric" icon={Phone} autoComplete="tel" value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} error={f.phone} placeholder="0300 555 0164" hint="Format: 03XX XXX XXXX" />
        <div>
          <Field label="Password" name="password" icon={LockSimple} password autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} error={f.password} placeholder="At least 8 letters and numbers" />
          {pw ? <Strength st={st} /> : null}
        </div>
        <Checkbox name="agree" defaultChecked={v.agree} error={f.agree}>I agree to the <Link href="/terms" className="underline">Terms</Link> and the <Link href="/privacy" className="underline">Privacy Policy</Link></Checkbox>
      </div>
      <Button pending={pending} icon={ArrowRight} className="mt-6">Continue</Button>
      <ReceiptFoot><span className="text-dash-sub">Already have an account?</span><Link href="/dashboard/sign-in" className={linkRed}>Sign in</Link></ReceiptFoot>
    </form>
  );
}

function Strength({ st }) {
  const good = st.score >= 3;
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1" aria-hidden>{[1, 2, 3, 4].map((n) => <span key={n} className={`h-1 flex-1 rounded-full ${n <= st.score ? (good ? 'bg-dash-green' : st.score === 2 ? 'bg-amber-500' : 'bg-dash-red') : 'bg-dash-line'}`} />)}</div>
      <p className="mt-1.5 flex justify-between gap-3 text-xs"><span className={`font-medium ${good ? 'text-dash-green' : 'text-dash-red-dark'}`}>{st.label}</span><span className="text-dash-sub">{st.hint}</span></p>
    </div>
  );
}

// ---------- Enter the 6 digit code
export function CodeForm({ email, sample }) {
  const [s, act, pending] = useActionState(verifyCodeAction, null);
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [wait, setWait] = useState(45);
  const [note, setNote] = useState('');
  const boxes = useRef([]);
  const form = useRef(null);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);
  useEffect(() => { if (s?.error) { setDigits(['', '', '', '', '', '']); boxes.current[0]?.focus(); } }, [s]);

  const put = (i, val) => {
    const d = val.replace(/\D/g, '');
    if (d.length > 1) { // pasted the whole code
      const all = d.slice(0, 6).split('');
      const nextDigits = [...all, ...Array(6 - all.length).fill('')];
      setDigits(nextDigits);
      boxes.current[Math.min(5, all.length)]?.focus();
      if (all.length === 6) setTimeout(() => form.current?.requestSubmit(), 50);
      return;
    }
    const n = [...digits]; n[i] = d; setDigits(n);
    if (d && i < 5) boxes.current[i + 1]?.focus();
    if (d && n.every(Boolean)) setTimeout(() => form.current?.requestSubmit(), 50);
  };
  const key = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft' && i > 0) boxes.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < 5) boxes.current[i + 1]?.focus();
  };
  const again = async () => { setNote(''); const r = await resendCodeAction(email); setNote(r.error ?? 'We sent a new code.'); if (!r.error) setWait(45); };
  const box = (i) => (
    <input key={i} ref={(el) => { boxes.current[i] = el; }} value={digits[i]} onChange={(e) => put(i, e.target.value)} onKeyDown={(e) => key(i, e)} onFocus={(e) => e.target.select()}
      inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={6} aria-label={`Digit ${i + 1} of 6`} autoFocus={i === 0}
      className={`h-14 w-11 rounded-[10px] text-center text-[1.5rem] font-semibold outline-none sm:h-[72px] sm:w-[60px] sm:text-[1.875rem] ${digits[i] ? 'bg-white ring-2 ring-dash-ink' : 'bg-dash-canvas ring-1 ring-dash-line focus:bg-white focus:ring-2 focus:ring-dash-red'} ${s?.error ? 'ring-dash-red' : ''}`} />
  );
  return (
    <form ref={form} action={act} noValidate>
      <ReceiptHead left="Sent to" right={email} />
      <ReceiptTitle title="Enter the code" text="We sent 6 digits to your email." />
      {s?.error ? <Note>{s.error}</Note> : null}
      {sample ? <Note tone="grey">Sample mode: any 6 digits work.</Note> : null}
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="code" value={digits.join('')} />
      <div className="flex items-center justify-between gap-2" role="group" aria-label="6 digit code">
        <div className="flex gap-1.5 sm:gap-2">{[0, 1, 2].map(box)}</div>
        <span aria-hidden className="h-0.5 w-2 rounded-full bg-dash-mute sm:w-3" />
        <div className="flex gap-1.5 sm:gap-2">{[3, 4, 5].map(box)}</div>
      </div>
      <Button pending={pending} icon={ArrowRight} className="mt-6">Confirm</Button>
      <div className="mt-4 flex items-center gap-2 text-sm text-dash-sub">
        <Clock className="size-[18px]" aria-hidden />
        <span className="flex-1" aria-live="polite">{wait > 0 ? `New code in 0:${String(wait).padStart(2, '0')}` : <button type="button" onClick={again} className={linkRed}>Send a new code</button>}</span>
        <Link href="/dashboard/create-account" className={linkRed}>Change email</Link>
      </div>
      {note ? <p role="status" className="mt-3 text-sm text-dash-sub">{note}</p> : null}
      <p className="mt-4 text-xs text-dash-mute">The email also has a link. Opening it on this device works too.</p>
    </form>
  );
}

// ---------- Set up the restaurant, step 2
const KINDS = [['restaurant', 'Restaurant', ForkKnife], ['cafe', 'Cafe', Coffee], ['fast_food', 'Fast food', Hamburger], ['bakery', 'Bakery', Cake]];
export function SetupForm({ name }) {
  const [s, act, pending] = useActionState(setupAction, null);
  const f = s?.fields ?? {}, v = s?.values ?? {};
  const [kind, setKind] = useState(v.kind ?? 'restaurant');
  return (
    <form action={act} noValidate>
      <Steps at={1} />
      <div className="dash-cut mb-6" />
      <ReceiptTitle title="Set up your restaurant" text={name ? `Hi ${name.split(' ')[0]}, you can change all of this later.` : 'You can change all of this later.'} size="md" />
      {s?.error ? <Note>{s.error}</Note> : null}
      <div className="space-y-4">
        <Field label="Restaurant name" name="name" icon={Storefront} defaultValue={v.name} error={f.name} placeholder="Ash Rasoi" autoFocus />
        <div className="grid grid-cols-[1.4fr_1fr] gap-4">
          <Field label="City and area" name="area" defaultValue={v.area} error={f.area} placeholder="Lahore, Gulberg" />
          <Field label="Tables" name="tables" type="number" inputMode="numeric" min={1} max={200} defaultValue={v.tables ?? 20} error={f.tables} />
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">What do you run?</legend>
          <input type="hidden" name="kind" value={kind} />
          <div role="radiogroup" className="grid grid-cols-4 gap-2">
            {KINDS.map(([k, label, Icon]) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`flex flex-col items-center gap-2 rounded-[10px] px-1 py-4 text-xs font-semibold transition-colors ${kind === k ? 'bg-dash-red text-white ring-1 ring-dash-red' : 'bg-dash-canvas text-dash-ink ring-1 ring-dash-line hover:bg-white'}`}>
                <Icon weight={kind === k ? 'fill' : 'regular'} className="size-6" aria-hidden />{label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="mt-6 grid grid-cols-[1fr_2fr] gap-3">
        <Link href="/dashboard/sign-in" className="inline-flex h-12 items-center justify-center rounded-[10px] border border-dash-edge bg-white font-semibold hover:bg-dash-canvas">Back</Link>
        <Button pending={pending} icon={ArrowRight}>Continue</Button>
      </div>
      <p className="mt-4 text-xs text-dash-mute">We make the tables and a QR code for each one. Next you print the table cards.</p>
    </form>
  );
}

// ---------- Forgot password
export function ForgotForm() {
  const [s, act, pending] = useActionState(forgotAction, null);
  return (
    <form action={act} noValidate>
      <ReceiptHead left="RestoraOS" right={<Now />} />
      <ReceiptTitle title="Forgot your password?" text="Write your email. We send a link to make a new one." size="md" />
      {s?.error ? <Note>{s.error}</Note> : null}
      <Field label="Email" name="login" type="email" icon={EnvelopeSimple} autoComplete="email" defaultValue={s?.values?.login} error={s?.fields?.login} placeholder="you@restaurant.com" autoFocus />
      <Button pending={pending} icon={PaperPlaneTilt} className="mt-6">Send the link</Button>
      <ReceiptFoot><Link href="/dashboard/sign-in" className={`inline-flex items-center gap-2 ${linkRed}`}><ArrowLeft className="size-[18px]" />Back to sign in</Link></ReceiptFoot>
    </form>
  );
}

export function ResendReset({ email }) {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await resendResetAction(email); setMsg(r.error ?? 'We sent it again.'); setBusy(false); }} className="inline-flex h-12 w-full items-center justify-center rounded-[10px] border border-dash-edge bg-white font-semibold hover:bg-dash-canvas disabled:text-dash-mute">{busy ? 'One moment…' : 'Send it again'}</button>
      {msg ? <p role="status" className="mt-2 text-center text-sm text-dash-sub">{msg}</p> : null}
    </>
  );
}

// ---------- Make a new password
export function NewPasswordForm({ email }) {
  const [s, act, pending] = useActionState(newPasswordAction, null);
  const [pw, setPw] = useState('');
  return (
    <form action={act} noValidate>
      <ReceiptHead left={email || 'RestoraOS'} right={<Now />} />
      <ReceiptTitle title="Make a new password" text="You will be signed out on other devices." size="md" />
      {s?.error ? <Note>{s.error}{s.expired ? <> <Link href="/dashboard/forgot" className="underline">Get a new link</Link></> : null}</Note> : null}
      <div className="space-y-4">
        <div>
          <Field label="New password" name="password" icon={LockKey} password autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} error={s?.fields?.password} autoFocus />
          {pw ? <Strength st={passwordStrength(pw)} /> : null}
        </div>
        <Field label="Write it again" name="again" icon={LockKey} password autoComplete="new-password" error={s?.fields?.again} />
      </div>
      <Button pending={pending} className="mt-6">Save password</Button>
    </form>
  );
}
