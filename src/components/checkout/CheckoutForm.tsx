'use client';
import Link from 'next/link';
import { useRef, useState, useTransition } from 'react';
import { Crosshair, Clock, Briefcase, CreditCard, DeviceMobile, Envelope, ForkKnife, House, Moped, NotePencil, Phone, Plus, ShieldCheck, Storefront, User, Money, Armchair, Check, MapPin } from '@phosphor-icons/react';
import { useCart } from '@/components/cart/CartProvider';
import { PhoneField } from '@/components/ui/PhoneField';
import { Field } from '@/components/ui/Field';
import { Dropdown } from '@/components/ui/Dropdown';
import { Chips, RadioCard } from '@/components/ui/Chips';
import { Receipt, ReceiptLines, ReceiptTotals, PAYMENT_TEXT, CHANNEL_TEXT } from '@/components/ui/Receipt';
import { rupees } from '@/lib/format';
import { emailError, nameError, phoneError } from '@/lib/validate';
import { placeOrderAction, type CheckoutState } from '@/app/actions/orders';
import type { Address, Branch, PaymentKind, ServiceMode } from '@/types/domain';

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
const TIMES = ['8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:30 PM'];
const ONLINE: PaymentKind[] = ['card', 'wallet'];

export function CheckoutForm({ addresses, branchName, branches, guest }: {
  addresses: Address[]; branchName: string; branches: Branch[]; guest: { name: string; phone: string; email: string };
}) {
  const c = useCart();
  const [pending, start] = useTransition();
  const requestId = useRef(typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : undefined);
  const [state, setState] = useState<CheckoutState>({});
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [later, setLater] = useState('9:00 PM');
  const [name, setName] = useState(guest.name);
  const [phone, setPhone] = useState(guest.phone);
  const [email, setEmail] = useState(guest.email);
  const [addr, setAddr] = useState(addresses[0]?.id ?? 'new');
  const [newAddr, setNewAddr] = useState('');
  const [newLabel, setNewLabel] = useState(addresses.length ? 'Other' : 'Home');
  const [saveNew, setSaveNew] = useState(true);
  const [riderNote, setRiderNote] = useState('');
  const [spot, setSpot] = useState<{ lat: number; lng: number } | null>(null);
  const [spotMsg, setSpotMsg] = useState<string | null>(null);
  const shareSpot = () => {
    if (!('geolocation' in navigator)) { setSpotMsg('This browser cannot share a location.'); return; }
    setSpotMsg('Finding you…');
    navigator.geolocation.getCurrentPosition(
      (p) => { setSpot({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }); setSpotMsg(`Location added, accurate to about ${Math.round(p.coords.accuracy)} m. The rider sees it on the map.`); },
      () => setSpotMsg('We could not get your location. Allow location in the browser, or just write the address.'),
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };
  const [table, setTable] = useState('');
  const open = branches.filter((b) => b.isOpen);
  const [pickupFrom, setPickupFrom] = useState(open[0]?.slug ?? '');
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

  const setMode = (m: ServiceMode) => {
    c.setMode(m);
    if (m === 'dine_in' && pay === 'cod') setPay('pay_at_table');
    if (m !== 'dine_in' && pay === 'pay_at_table') setPay('cod');
    setState({});
  };
  const address = addr === 'new' ? newAddr.trim() : addresses.find((a) => a.id === addr)?.line;

  // the same checks as the server, so the guest sees problems straight away
  const check = () => {
    const e: Record<string, string> = {};
    const n = nameError(name); if (n) e.name = n;
    const p = phoneError(phone); if (p) e.phone = p;
    const m = emailError(email); if (m) e.email = m;
    if (c.mode === 'delivery' && (address?.length ?? 0) < 8) e.address = address ? 'Add the full address: house, street and area.' : 'Pick an address or add a new one.';
    if (c.mode === 'dine_in' && !(+table >= 1 && +table <= 50)) e.table = 'Add your table number, from 1 to 50. It is on the card on your table.';
    if (c.mode === 'pickup' && !pickupFrom) e.branch = 'Pick where you will collect it.';
    return e;
  };

  const submit = () => {
    const e = check();
    if (Object.keys(e).length) {
      setState({ errors: e, message: 'Some details need a fix. They are marked in red.' });
      document.getElementById(Object.keys(e)[0] === 'address' && addr !== 'new' ? 'step-3' : Object.keys(e)[0])?.focus();
      return;
    }
    start(async () => {
      const r = await placeOrderAction({
        requestId: requestId.current, service: c.mode, code: c.code || undefined, name, phone, email: email || undefined,
        address: c.mode === 'delivery' ? address : undefined, riderNote: c.mode === 'delivery' ? riderNote || undefined : undefined,
        saveAddressAs: c.mode === 'delivery' && addr === 'new' && saveNew ? newLabel : undefined,
        dropoff: c.mode === 'delivery' && spot ? spot : undefined,
        table: c.mode === 'dine_in' ? +table : undefined, branch: c.mode === 'pickup' ? pickupFrom : undefined,
        when, laterTime: when === 'later' ? later : undefined, payment: pay,
        lines: c.lines.map((l) => ({ slug: l.slug, quantity: l.quantity, sizeId: l.sizeId, extraIds: l.extraIds, note: l.note })),
      });
      if (r) setState(r); // on success the action moves to the next page
    });
  };

  const payOptions: { v: PaymentKind; icon: React.ReactNode }[] = [
    c.mode === 'dine_in' ? { v: 'pay_at_table', icon: <Money className="size-5" /> } : { v: 'cod', icon: <Money className="size-5" /> },
    { v: 'card', icon: <CreditCard className="size-5" /> }, { v: 'wallet', icon: <DeviceMobile className="size-5" /> },
  ];
  const payText = (v: PaymentKind) =>
    v === 'cod' ? `Pay ${rupees(c.totals.total)} ${c.mode === 'pickup' ? 'at the counter' : 'to the rider at the door'}`
    : v === 'pay_at_table' ? `Pay ${rupees(c.totals.total)} after your meal` : v === 'card' ? 'Visa or Mastercard, on the next page' : 'Approve on your phone, on the next page';
  const button = pending ? 'Placing your order…' : ONLINE.includes(pay) ? `Go to payment, ${rupees(c.totals.total)}` : `Place order, ${rupees(c.totals.total)}`;

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} noValidate className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start lg:gap-16">
      <div className="space-y-5">
        <Block n={1} title="How do you want it?" text="We deliver to Gulberg, DHA and Model Town">
          <div role="radiogroup" aria-label="Service" className="grid gap-3 sm:grid-cols-3">
            {([['dine_in', 'Dine in', 'Ready when you sit', ForkKnife], ['pickup', 'Pickup', 'Ready in 25 minutes', Storefront], ['delivery', 'Delivery', 'About 40 minutes, Rs 150', Moped]] as const).map(([v, t, s, I]) => (
              <button key={v} type="button" role="radio" aria-checked={c.mode === v} onClick={() => setMode(v)}
                className={`flex flex-col gap-3 rounded-[4px] border p-4 text-left ${c.mode === v ? 'border-gold bg-raise' : 'border-line bg-rail/60 hover:border-mute'}`}>
                <span className="flex justify-between"><span className={`grid size-10 place-items-center rounded-full ${c.mode === v ? 'bg-gold text-ink' : 'bg-raise text-gold'}`}><I className="size-5" /></span>
                  <span aria-hidden className={`grid size-5 place-items-center rounded-full border ${c.mode === v ? 'border-gold' : 'border-mute'}`}>{c.mode === v ? <span className="size-2.5 rounded-full bg-gold" /> : null}</span></span>
                <span><span className="block font-semibold text-cream">{t}</span><span className="block text-xs text-blush">{s}</span></span>
              </button>
            ))}
          </div>
          {c.mode !== 'dine_in' ? (
            <>
              <p className="mt-5 text-xs text-blush">When?</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <Chips label="When" value={when} onChange={setWhen} options={[{ value: 'now', label: 'As soon as possible' }, { value: 'later', label: 'Schedule for later' }]} />
                {when === 'later' ? (
                  <Dropdown label="Time" icon={<Clock className="size-5" />} value={later} onChange={setLater} className="w-52"
                    options={TIMES.map((t) => ({ value: t, label: `Tonight, ${t}` }))} />
                ) : null}
              </div>
            </>
          ) : null}
        </Block>

        <Block n={2} title="Your details" text="From your account. We send order updates to this number">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="name" label="Name" icon={<User className="size-5" />} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Your full name" error={err.name} />
            <PhoneField id="phone" value={phone} onChange={setPhone} error={err.phone} />
            <Field id="email" label="Email, for the receipt" icon={<Envelope className="size-5" />} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" placeholder="you@example.com" error={err.email} className="sm:col-span-2" />
          </div>
        </Block>

        {c.mode === 'delivery' ? (
          <Block n={3} title="Where should it go?" text={addresses.length ? 'Pick a saved address or add a new one' : 'Add the address for this order'}>
            {addresses.length ? (
              <div role="radiogroup" aria-label="Address" className="grid gap-3 sm:grid-cols-2">
                {addresses.map((a) => { const I = ADDR_ICON[a.icon]; return <RadioCard key={a.id} checked={addr === a.id} onSelect={() => setAddr(a.id)} icon={<I className="size-5" />} title={a.label} text={a.line} />; })}
                <RadioCard checked={addr === 'new'} onSelect={() => setAddr('new')} icon={<Plus className="size-5" />} title="New address" text="Deliver somewhere else" />
              </div>
            ) : null}
            {addr === 'new' ? (
              <div className={addresses.length ? 'mt-4 space-y-3' : 'space-y-3'}>
                <Field id="address" label="House, street and area" icon={<MapPin className="size-5" />} value={newAddr} onChange={(e) => setNewAddr(e.target.value)} autoComplete="street-address" placeholder="House 14, Street 12, DHA Phase 5" error={err.address} />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Chips label="Save it as" value={newLabel} onChange={setNewLabel} options={[{ value: 'Home', label: 'Home' }, { value: 'Office', label: 'Office' }, { value: 'Other', label: 'Other' }]} />
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-cream">
                    <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} className="peer sr-only" />
                    <span aria-hidden className={`grid size-5 place-items-center rounded-[2px] border peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-gold ${saveNew ? 'border-gold bg-gold text-ink' : 'border-mute'}`}>{saveNew ? <Check weight="bold" className="size-3.5" /> : null}</span>
                    Save to my account
                  </label>
                </div>
              </div>
            ) : err.address ? <p className="mt-2 text-xs text-rose">{err.address}</p> : null}
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" onClick={shareSpot} className={`chip ${spot ? '!border-gold !text-gold-light' : ''}`}><Crosshair className="size-4" />{spot ? 'Location shared' : 'Use my current location'}</button>
              {spotMsg ? <p aria-live="polite" className="text-xs text-blush">{spotMsg}</p> : <p className="text-xs text-mute">Optional. It helps the rider find you and shows you on the live map.</p>}
            </div>
            <Field id="rider" label="Note for the rider" icon={<NotePencil className="size-5" />} value={riderNote} onChange={(e) => setRiderNote(e.target.value)} maxLength={200} placeholder="Ring the bell at the side gate" className="mt-3" />
          </Block>
        ) : c.mode === 'dine_in' ? (
          <Block n={3} title="Where are you sitting?" text="Add your table number. It is on the card on your table">
            <Field id="table" label="Table number" icon={<Armchair className="size-5" />} value={table} onChange={(e) => setTable(e.target.value.replace(/\D/g, '').slice(0, 2))} inputMode="numeric" placeholder="15" error={err.table} />
            <Link href="/live-tables" className="link-caps mt-4">No table yet? Pick one on the map</Link>
          </Block>
        ) : (
          <Block n={3} title="Where do you pick it up?" text="Show your order number at the counter">
            <div role="radiogroup" aria-label="Kitchen" className="grid gap-3 sm:grid-cols-2">
              {open.map((b) => <RadioCard key={b.slug} checked={pickupFrom === b.slug} onSelect={() => setPickupFrom(b.slug)} icon={<Storefront className="size-5" />} title={b.name} text={b.address} />)}
            </div>
            {err.branch ? <p className="mt-2 text-xs text-rose">{err.branch}</p> : null}
          </Block>
        )}

        <Block n={4} title="How will you pay?" text={c.mode === 'dine_in' ? 'After your meal, or online now' : c.mode === 'pickup' ? 'At the counter, or online now' : 'When the food arrives, or online now'}>
          <div role="radiogroup" aria-label="Payment" className="space-y-3">
            {payOptions.map((o) => <RadioCard key={o.v} checked={pay === o.v} onSelect={() => setPay(o.v)} icon={o.icon} title={o.v === 'cod' && c.mode === 'pickup' ? 'Cash at the counter' : PAYMENT_TEXT[o.v].title} text={payText(o.v)} />)}
          </div>
          {err.payment ? <p className="mt-2 text-xs text-rose">{err.payment}</p> : null}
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
            <p className="font-semibold">{pay === 'cod' && c.mode === 'pickup' ? 'Cash at the counter' : PAYMENT_TEXT[pay].title}</p><p className="text-sub">{payText(pay)}</p>
            <div className="mt-2 flex justify-between border-t border-edge pt-2"><span className="text-sub">{c.mode === 'delivery' ? 'To' : c.mode === 'pickup' ? 'From' : 'Table'}</span>
              <span className="max-w-[60%] truncate text-right font-semibold">{c.mode === 'delivery' ? address || 'Add an address' : c.mode === 'pickup' ? open.find((b) => b.slug === pickupFrom)?.name ?? branchName : table || 'Add your table'}</span></div>
            <div className="mt-1 flex justify-between"><span className="text-sub">Ordered on</span><span className="font-semibold">{CHANNEL_TEXT.website}</span></div>
          </div>
          {state.message ? <p role="alert" className="mt-4 text-sm font-medium text-live">{state.message}</p> : null}
          <button type="submit" disabled={pending || !c.ready} className="btn btn-maroon mt-5 h-[54px] w-full disabled:opacity-60">{button}</button>
          <p className="mt-3 text-center text-[0.6875rem] text-sub">You can cancel until the kitchen starts cooking.</p>
        </Receipt>
      </aside>
    </form>
  );
}
