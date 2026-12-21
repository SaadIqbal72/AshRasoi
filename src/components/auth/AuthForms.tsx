'use client';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { Check, Envelope, Eye, EyeSlash, LockSimple, Phone, User } from '@phosphor-icons/react';
import { Field } from '@/components/ui/Field';
import { googleAction, newPasswordAction, resetPasswordAction, signInAction, signUpAction } from '@/app/actions/auth';

function Password({ error, autoComplete }: { error?: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field id="password" name="password" type={show ? 'text' : 'password'} tone="paper" label="Password" icon={<LockSimple className="size-5" />} autoComplete={autoComplete} error={error}
      trailing={<button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="self-center p-1 text-sub hover:text-ink">{show ? <EyeSlash className="size-5" /> : <Eye className="size-5" />}</button>} />
  );
}

function GoogleButton({ next = '/account' }: { next?: string }) {
  return (
    <button type="submit" formAction={googleAction} formNoValidate name="next" value={next} className="btn mt-3 w-full border border-edge bg-white text-ink hover:bg-paper">
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" /><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" /><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" /><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9Z" /></svg>
      Continue with Google
    </button>
  );
}

export function SignInForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState(signInAction, {});
  const [remember, setRemember] = useState(true);
  const err = state.errors ?? {};
  return (
    <form action={action} noValidate>
      <input type="hidden" name="next" value={next ?? '/account'} />
      <h1 className="font-display text-[1.75rem] leading-tight">Good to see you</h1>
      <p className="text-xs text-sub">Your orders, bookings and addresses are waiting.</p>
      <div className="mt-5 space-y-3">
        <Field id="email" name="email" type="email" tone="paper" label="Email" icon={<Envelope className="size-5" />} autoComplete="email" placeholder="you@example.com" error={err.email} />
        <Password error={err.password} autoComplete="current-password" />
      </div>
      <div className="mt-3 flex items-center justify-between text-xs">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" name="remember" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="peer sr-only" />
          <span aria-hidden className={`grid size-4 place-items-center rounded-[2px] border peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold ${remember ? 'border-ink bg-ink text-cream' : 'border-sub'}`}>{remember ? <Check weight="bold" className="size-3" /> : null}</span>
          Keep me signed in
        </label>
        <Link href="/forgot-password" className="font-semibold hover:underline">Forgot password?</Link>
      </div>
      {state.message || notice ? <p role="alert" className="mt-3 text-sm text-live">{state.message ?? notice}</p> : null}
      <button disabled={pending} className="btn btn-ink mt-5 w-full">{pending ? 'Signing in…' : 'Sign in'}</button>
      <GoogleButton next={next} />
      <p className="mt-5 text-center text-xs text-sub">New here? <Link href={next && next !== '/account' ? `/sign-up?next=${encodeURIComponent(next)}` : '/sign-up'} className="font-semibold text-ink hover:underline">Create an account</Link></p>
    </form>
  );
}

export function SignUpForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signUpAction, {});
  const err = state.errors ?? {};
  return (
    <form action={action} noValidate>
      <input type="hidden" name="next" value={next ?? '/account'} />
      <h1 className="font-display text-[1.75rem] leading-tight">Pull up a chair</h1>
      <p className="text-xs text-sub">Save your address and your favourite table.</p>
      <div className="mt-5 space-y-3">
        <Field id="name" name="name" tone="paper" label="Name" icon={<User className="size-5" />} autoComplete="name" placeholder="Your full name" error={err.name} />
        <Field id="phone" name="phone" tone="paper" label="Phone" icon={<Phone className="size-5" />} autoComplete="tel" inputMode="tel" placeholder="0300 555 0164" error={err.phone} />
        <Field id="email" name="email" type="email" tone="paper" label="Email" icon={<Envelope className="size-5" />} autoComplete="email" placeholder="you@example.com" error={err.email} />
        <Password error={err.password} autoComplete="new-password" />
      </div>
      {state.message ? <p role="alert" className="mt-3 text-sm text-live">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-ink mt-5 w-full">{pending ? 'Creating…' : 'Create account'}</button>
      <GoogleButton next={next} />
      <p className="mt-5 text-center text-xs text-sub">Already have an account? <Link href={next ? `/sign-in?next=${encodeURIComponent(next)}` : '/sign-in'} className="font-semibold text-ink hover:underline">Sign in</Link></p>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(resetPasswordAction, {});
  return (
    <form action={action} noValidate>
      <h1 className="font-display text-[1.75rem] leading-tight">Set a new password</h1>
      <p className="text-xs text-sub">Add your email and we send you a link.</p>
      <div className="mt-5"><Field id="email" name="email" type="email" tone="paper" label="Email" icon={<Envelope className="size-5" />} autoComplete="email" placeholder="you@example.com" error={state.errors?.email} /></div>
      {state.message ? <p role="status" className="mt-3 text-sm text-green-dark">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-ink mt-5 w-full">{pending ? 'Sending…' : 'Send the link'}</button>
      <p className="mt-5 text-center text-xs text-sub"><Link href="/sign-in" className="font-semibold text-ink hover:underline">Back to sign in</Link></p>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action, pending] = useActionState(newPasswordAction, {});
  return (
    <form action={action} noValidate>
      <h1 className="font-display text-[1.75rem] leading-tight">Pick a new password</h1>
      <p className="text-xs text-sub">Use at least 8 characters.</p>
      <div className="mt-5"><Password error={state.errors?.password} autoComplete="new-password" /></div>
      {state.message ? <p role="alert" className="mt-3 text-sm text-live">{state.message}</p> : null}
      <button disabled={pending} className="btn btn-ink mt-5 w-full">{pending ? 'Saving…' : 'Save the new password'}</button>
    </form>
  );
}
