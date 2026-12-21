'use client';
import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { Bag, Briefcase, CreditCard, DeviceMobile, Envelope, ForkKnife, House, Moped, NotePencil, Phone, Plus, ShieldCheck, Storefront, User, Money, Armchair } from '@phosphor-icons/react';
import { useCart } from '@/components/cart/CartProvider';
import { Field } from '@/components/ui/Field';
import { Chips, RadioCard } from '@/components/ui/Chips';
import { Receipt, ReceiptLines, ReceiptTotals, PAYMENT_TEXT, CHANNEL_TEXT } from '@/components/ui/Receipt';
import { rupees } from '@/lib/format';
import { placeOrderAction, type CheckoutState } from '@/app/actions/orders';
import type { Address, PaymentKind, ServiceMode } from '@/types/domain';

function Block({ n, title, text, children }: { n: number; title: string; text: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`step-${n}`} className="rounded-[4px] border border-line bg-deep/60 p-5 sm:p-6">
      <div className="flex gap-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gold text-xs font-bold text-ink">{n}</span>
        <div><h2 id={`step-${n}`} className="font-display text-[1.375rem] leading-tight text-cream">{title}</h2><p className="text-xs text-blush">{text}</p></div>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

const ADDR_ICON = { home: House, office: Briefcase };

export function CheckoutForm({ addresses, branchName }: { addresses: Address[]; branchName: string }) {
  const c = useCart();
  const [pending, start] = useTransition();
  const requestId = useRef(typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : undefined);
  const [state, setState] = useState<CheckoutState>({});
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [later, setLater] = useState('9:00 PM');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addr, setAddr] = useState(addresses[0]?.id ?? 'new');
  const [newAddr, setNewAddr] = useState('');
  const [riderNote, setRiderNote] = useState('');
  const [table, setTable] = useState('');
  const [pay, setPay] = useState<PaymentKind>(c.mode === 'dine_in' ? 'pay_at_table' : 'cod');
  const err = state.errors ?? {};

  if (c.ready && !c.lines.length) {
    return (
      <div className="rounded-[4px] border border-line p-10 text-center">
        <p className="font-display text-3xl text-cream">Your order is empty</p>
        <p className="mt-2 text-blush">Add a dish from the menu, then come back here.</p>
        <Link href="/menu" className="btn btn-gold mt-6">See the menu</Link>
      </div>
    );
  }

  const setMode = (m: ServiceMode) => { c.setMode(m); setPay(m === 'dine_in' ? 'pay_at_table' : pay === 'pay_at_table' ? 'cod' : pay); };
  const address = addr === 'new' ? newAddr.trim() : addresses.find((a) => a.id === addr)?.line;
  const submit = () => start(async () => {
    const r = await placeOrderAction({
      requestId: requestId.current, service: c.mode, code: c.code || undefined, name, phone, email: email || undefined,
      address: c.mode === 'delivery' ? address : undefined, riderNote: riderNote || undefined, table: table ? +table : undefined,
      when, laterTime: when === 'later' ? later : undefined, payment: pay,
      lines: c.lines.map((l) => ({ slug: l.slug, quantity: l.quantity, sizeId: l.sizeId, extraIds: l.extraIds, note: l.note })),
    });
    // On success the action moves to the order page, so we only get here on a problem.
    if (r) setState(r);
  });

  const payOptions: { v: PaymentKind; icon: React.ReactNode }[] = c.mode === 'dine_in'
    ? [{ v: 'pay_at_table', icon: <Money className="size-5" /> }, { v: 'card', icon: <CreditCard className="size-5" /> }, { v: 'wallet', icon: <DeviceMobile className="size-5" /> }]
    : [{ v: 'cod', icon: <Money className="size-5" /> }, { v: 'card', icon: <CreditCard className="size-5" /> }, { v: 'wallet', icon: <DeviceMobile className="size-5" /> }];

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start lg:gap-16">
      <div className="space-y-5">
        <Block n={1} title="How do you want it?" text="We deliver to Gulberg, DHA and Model Town">
          <div role="radiogroup" aria-label="Service" className="grid gap-3 sm:grid-cols-3">
            {([['dine_in', 'Dine in', 'Pick a table on the map', ForkKnife], ['pickup', 'Pickup', 'Ready in 25 minutes', Storefront], ['delivery', 'Delivery', 'About 40 minutes, Rs 150', Moped]] as const).map(([v, t, s, I]) => (
              <button key={v} type="button" role="radio" aria-checked={c.mode === v} onClick={() => setMode(v)}
                className={`flex flex-col gap-3 rounded-[4px] border p-4 text-left ${c.mode === v ? 'border-gold bg-raise' : 'border-line bg-rail/60 hover:border-mute'}`}>
                <span className="flex justify-between"><span className={`grid size-10 place-items-center rounded-full ${c.mode === v ? 'bg-gold text-ink' : 'bg-raise text-gold'}`}><I className="size-5" /></span>
                  <span aria-hidden className={`grid size-5 place-items-center rounded-full border ${c.mode === v ? 'border-gold' : 'border-mute'}`}>{c.mode === v ? <span className="size-2.5 rounded-full bg-gold" /> : null}</span></span>
                <span><span className="block font-semibold text-cream">{t}</span><span className="block text-xs text-blush">{s}</span></span>
              </button>
            ))}
          </div>
          <p className="mt-5 text-xs text-blush">When?</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Chips label="When" value={when} onChange={setWhen} options={[{ value: 'now', label: 'As soon as possible' }, { value: 'later', label: 'Schedule for later' }]} />
            {when === 'later' ? (
              <select aria-label="Time" value={later} onChange={(e) => setLater(e.target.value)} className="h-10 rounded-[2px] border border-line bg-rail px-3 text-sm text-cream">
                {['8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM'].map((t) => <option key={t}>{t}</option>)}
              </select>
            ) : null}
          </div>
        </Block>

        <Block n={2} title="Your details" text="We send order updates to this number">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="name" label="Name" icon={<User className="size-5" />} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Your full name" error={err.name} />
            <Field id="phone" label="Phone" icon={<Phone className="size-5" />} value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" placeholder="0300 555 0164" error={err.phone} />
            <Field id="email" label="Email, for the receipt" icon={<Envelope className="size-5" />} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@example.com" error={err.email} className="sm:col-span-2" />
          </div>
        </Block>

        {c.mode === 'delivery' ? (
          <Block n={3} title="Where should it go?" text="Pick a saved address or add a new one">
            <div role="radiogroup" aria-label="Address" className="grid gap-3 sm:grid-cols-2">
              {addresses.map((a) => { const I = ADDR_ICON[a.icon]; return <RadioCard key={a.id} checked={addr === a.id} onSelect={() => setAddr(a.id)} icon={<I className="size-5" />} title={a.label} text={a.line} />; })}
            </div>
            {addr === 'new' ? <Field id="address" label="New address" icon={<House className="size-5" />} value={newAddr} onChange={(e) => setNewAddr(e.target.value)} autoComplete="street-address" placeholder="House, street, area" error={err.address} className="mt-3" />
              : err.address ? <p className="mt-2 text-xs text-rose">{err.address}</p> : null}
            <Field id="rider" label="Note for the rider" icon={<NotePencil className="size-5" />} value={riderNote} onChange={(e) => setRiderNote(e.target.value)} placeholder="Ring the bell at the side gate" className="mt-3" />
            {addr !== 'new' ? <button type="button" onClick={() => setAddr('new')} className="link-caps mt-4"><Plus className="size-4" />Add a new address</button> : null}
          </Block>
        ) : c.mode === 'dine_in' ? (
          <Block n={3} title="Where are you sitting?" text="Add your table number, or book one on the live map">
            <Field id="table" label="Table number" icon={<Armchair className="size-5" />} value={table} onChange={(e) => setTable(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="15" />
            <Link href="/live-tables" className="link-caps mt-4">No table yet? Pick one on the map</Link>
          </Block>
        ) : (
          <Block n={3} title="Where do you pick it up?" text="Show your order number at the counter">
            <RadioCard checked onSelect={() => {}} icon={<Bag className="size-5" />} title={branchName} text="Main Boulevard, Gulberg III. Pickup counter at the entrance." />
          </Block>
        )}

        <Block n={4} title="How will you pay?" text={c.mode === 'dine_in' ? 'Pay after your meal, or online now' : 'Pay when the food arrives, or online now'}>
          <div role="radiogroup" aria-label="Payment" className="space-y-3">
            {payOptions.map((o) => <RadioCard key={o.v} checked={pay === o.v} onSelect={() => setPay(o.v)} icon={o.icon} title={PAYMENT_TEXT[o.v].title} text={PAYMENT_TEXT[o.v].text(c.totals.total)} />)}
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-blush"><ShieldCheck className="size-4 text-gold" />Online payments open a secure payment page. We never see your card number.</p>
        </Block>
      </div>

      <aside className="lg:sticky lg:top-28">
        <Receipt>
          <div className="flex items-baseline justify-between"><h2 className="font-display text-xl">Your order</h2><span className="text-xs text-sub">{c.count} {c.count === 1 ? 'dish' : 'dishes'}</span></div>
          <div className="receipt-rule my-4" />
          <ReceiptLines lines={c.lines} />
          <div className="receipt-rule my-4" />
          <ReceiptTotals t={c.totals} code={c.code} />
          <div className="mt-4 rounded-[2px] bg-paper p-3 text-xs">
            <p className="font-semibold">{PAYMENT_TEXT[pay].title}</p><p className="text-sub">{PAYMENT_TEXT[pay].text(c.totals.total)}</p>
            <div className="mt-2 flex justify-between border-t border-edge pt-2"><span className="text-sub">Ordered on</span><span className="font-semibold">{CHANNEL_TEXT.website}</span></div>
          </div>
          {state.message ? <p role="alert" className="mt-4 text-sm font-medium text-live">{state.message}</p> : null}
          <button type="submit" disabled={pending || !c.ready} className="btn btn-ink mt-5 w-full disabled:opacity-60">{pending ? 'Placing your order…' : `Place order, ${rupees(c.totals.total)}`}</button>
          <p className="mt-3 text-center text-[0.6875rem] text-sub">You can cancel until the kitchen starts cooking.</p>
        </Receipt>
      </aside>
    </form>
  );
}
