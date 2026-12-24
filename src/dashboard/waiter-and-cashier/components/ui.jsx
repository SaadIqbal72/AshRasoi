'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCircle, Clock, CookingPot, Moped, ForkKnife, HandCoins, Prohibit, ShoppingBag, Warning, X } from '@/global/components/icons';

import { at, rs } from '@/dashboard/waiter-and-cashier/lib/format';
export { at, rs };
export const SERVICE = { dine_in: ['Dine in', ForkKnife], pickup: ['Takeaway', ShoppingBag], delivery: ['Delivery', Moped] };

/** Re-reads the screen from the server every few seconds, so new QR orders show up. */
export function useLiveRefresh(ms = 8000) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) router.refresh(); }, ms);
    const v = () => { if (!document.hidden) router.refresh(); };
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [router, ms]);
}

export function useNow(ms = 15000) {
  // Start on the whole minute, so the server and the browser draw the same "5 min left" while the page loads
  // (otherwise React throws the page away and draws it again). The exact time comes in right after.
  const [now, setNow] = useState(() => Math.floor(Date.now() / 60_000) * 60_000);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}

/** How late or how soon: the clock starts when staff accept. */
export function timing(o, now) {
  const start = new Date(o.events?.accepted?.at ?? o.placedAt).getTime();
  const due = start + (Number(o.minutes) || 15) * 60_000;
  const left = Math.ceil((due - now) / 60_000);
  const total = (Number(o.minutes) || 15) * 60_000;
  return { left, due, late: left < 0 && ['accepted', 'cooking'].includes(o.status), progress: Math.max(0.04, Math.min(1, (now - start) / total)) };
}

/** Status of an order in plain words, with colour and icon. */
export function statusOf(o, now) {
  const t = timing(o, now);
  if (o.status === 'new') return { label: 'New', tone: 'new', icon: Bell };
  if (o.status === 'cancelled') return { label: 'Cancelled', tone: 'grey', icon: Prohibit };
  if (o.status === 'ready') return { label: o.service === 'dine_in' ? 'Ready to serve' : 'Ready', tone: 'green', icon: CheckCircle };
  if (o.status === 'on_the_way') return { label: 'On the way', tone: 'blue', icon: Moped };
  if (o.status === 'served' || o.status === 'delivered') return o.paid ? { label: 'Paid', tone: 'green', icon: HandCoins } : { label: o.service === 'delivery' ? 'Delivered' : 'Served', tone: 'grey', icon: CheckCircle };
  if (t.late) return { label: `${-t.left} min over`, tone: 'late', icon: Warning };
  return { label: t.left <= 1 ? 'Any minute' : `${t.left} min left`, tone: 'cooking', icon: o.status === 'cooking' ? CookingPot : Clock };
}

const TONE = {
  new: 'bg-[#fdecea] text-[#b82118]', late: 'bg-[#d92b20] text-white', cooking: 'bg-[#fff1d1] text-[#855300]',
  green: 'bg-[#e3f4eb] text-[#1c7549]', grey: 'bg-[#f0f0f2] text-[#5f5f66]', blue: 'bg-[#e6eefc] text-[#1f4fa8]',
};
export function Pill({ s, className = '' }) {
  const I = s.icon;
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[s.tone]} ${className}`}><I weight="bold" className="size-3.5" aria-hidden />{s.label}</span>;
}
export const toneBar = (tone) => ({ late: 'bg-[#d92b20]', cooking: 'bg-[#f0803c]', green: 'bg-[#1c7549]', new: 'bg-[#d92b20]' }[tone] ?? 'bg-[#d5d5da]');
export const toneBadge = (tone) => ({ new: 'bg-[#fdecea] text-[#b82118]', late: 'bg-[#d92b20] text-white', cooking: 'bg-[#fff1d1] text-[#855300]', green: 'bg-[#e3f4eb] text-[#1c7549]' }[tone] ?? 'bg-[#f0f0f2] text-[#3a3a3e]');

/** Small round dish photo. */
export function Dish({ src, size = 36 }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" width={size} height={size} className="shrink-0 rounded-[8px] object-cover" style={{ width: size, height: size }} /> : <span className="shrink-0 rounded-[8px] bg-[#f0f0f2]" style={{ width: size, height: size }} />;
}

/** Popup with a dark backdrop. Escape and the X close it, focus goes back where it was. */
export function Modal({ onClose, children, label, wide }) {
  const box = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    box.current?.focus();
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4" role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" aria-label="Close" onClick={onClose} className="fixed inset-0 bg-[#2a0509]/70" />
      <div ref={box} tabIndex={-1} className={`relative w-full outline-none ${wide ? 'max-w-[880px]' : 'max-w-[560px]'}`}>
        <button type="button" onClick={onClose} aria-label="Close" className="absolute -right-2 -top-2 z-10 grid size-10 place-items-center rounded-full bg-white text-[#1f1f1f] shadow-lg hover:bg-[#f5f5f6] sm:-right-12 sm:top-0"><X className="size-5" /></button>
        {children}
      </div>
    </div>
  );
}

/** The printed receipt: restaurant on top, lines, total, a barcode. Used on Orders and after a payment. */
export function ReceiptPaper({ restaurant, branchLine, order, payment, staffLabel = 'Waiter', staff }) {
  const items = order.items ?? [];
  const n = items.reduce((s, i) => s + i.quantity, 0);
  const [S, Icon] = SERVICE[order.service] ?? SERVICE.dine_in;
  const bars = String(order.no).padEnd(10, '7').split('').flatMap((d, i) => [1 + (Number(d) % 3), 1 + ((i + Number(d)) % 2)]);
  return (
    <div className="mx-auto w-full max-w-[300px]">
      <div aria-hidden className="relative h-4 rounded-[8px] bg-[#272727]"><span className="absolute right-3 top-1.5 size-1 rounded-full bg-[#3e9a66]" /></div>
      <div className="mx-2 -mt-1.5 bg-white px-5 pb-4 pt-6 text-[#1f1f1f] shadow-[0_8px_24px_-12px_rgb(0_0_0/.35)]">
        <div className="text-center">
          <span className="mx-auto grid size-8 place-items-center rounded-[8px] bg-[var(--color-base)] text-gold"><svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M12 5a1.5 1.5 0 0 1 1.5 1.5v.6A7 7 0 0 1 19 14H5a7 7 0 0 1 5.5-6.9v-.6A1.5 1.5 0 0 1 12 5Zm-9 10.5h18v1.8H3z" /></svg></span>
          <p className="mt-2 font-display text-lg">{restaurant}</p>
          <p className="text-[11px] text-[#5f5f66]">{branchLine}</p>
        </div>
        <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-[#d5d5da] pt-3"><span className="font-semibold">{order.table ? `Table ${order.table}` : order.customer ?? S}</span><span className="text-xs text-[#5f5f66]">Order {order.no}</span></div>
        <div className="mt-2 flex justify-between text-[11px]"><span><span className="block text-[#8e8e95]">{staffLabel}</span><span className="font-semibold">{staff || '—'}</span></span><span className="text-right"><span className="block text-[#8e8e95]">Date</span><span className="font-semibold">{new Date(order.placedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Karachi' })}</span></span></div>
        <p className="mt-3 flex items-center justify-between rounded-[6px] bg-[#f5f5f6] px-2.5 py-1.5 text-[11px] font-medium"><span className="inline-flex items-center gap-1.5"><Icon className="size-3.5" />{S}</span><span>{at(order.placedAt)}</span></p>
        <ul className="mt-3 space-y-2 border-b border-dashed border-[#d5d5da] pb-3 text-xs">
          {items.map((i) => <li key={i.id} className="flex gap-2"><span className="w-6 font-semibold text-[#b82118]">{i.quantity}×</span><span className="flex-1">{i.name}{i.options ? <span className="block text-[10px] text-[#8e8e95]">{i.options}</span> : null}</span><span>{rs(i.lineTotal)}</span></li>)}
        </ul>
        <dl className="mt-3 space-y-1 text-xs">
          <div className="flex justify-between"><dt className="text-[#5f5f66]">{n} items</dt><dd>{rs(order.total)}</dd></div>
          <div className="flex justify-between"><dt className="text-[#5f5f66]">Discount</dt><dd>{payment?.discount ? rs(payment.discount) : 'None'}</dd></div>
          <div className="flex justify-between"><dt className="text-[#5f5f66]">Tax</dt><dd>Included</dd></div>
          <div className="flex justify-between pt-1 text-sm font-semibold"><dt>Total</dt><dd className="font-display text-lg">{rs(payment?.paid ?? order.total)}</dd></div>
          {payment?.method === 'cash' ? <><div className="flex justify-between border-t border-dashed border-[#d5d5da] pt-2"><dt className="text-[#5f5f66]">Cash received</dt><dd>{rs(payment.received)}</dd></div><div className="flex justify-between"><dt className="text-[#5f5f66]">Change</dt><dd>{rs(payment.change)}</dd></div></> : payment ? <div className="flex justify-between border-t border-dashed border-[#d5d5da] pt-2"><dt className="text-[#5f5f66]">Paid by</dt><dd className="capitalize">{payment.method}</dd></div> : null}
        </dl>
        <div aria-hidden className="mt-4 flex h-10 items-stretch justify-center gap-px">{bars.map((w, i) => <span key={i} className={i % 2 ? 'bg-transparent' : 'bg-[#1f1f1f]'} style={{ width: w }} />)}</div>
        <p className="mt-1 text-center text-[10px] tracking-[0.2em] text-[#5f5f66]">RS {order.no} {new Date(order.placedAt).toLocaleDateString('en-GB', { timeZone: 'Asia/Karachi' }).replace(/\//g, '')}</p>
        {payment ? <p className="mt-2 text-center text-[11px] text-[#5f5f66]">Thank you. Come again.</p> : null}
      </div>
      <div aria-hidden className="mx-2 h-2.5 bg-[linear-gradient(135deg,#fff_50%,transparent_50%),linear-gradient(225deg,#fff_50%,transparent_50%)] bg-[length:12px_10px] bg-repeat-x" />
    </div>
  );
}

export function Toast({ msg, tone = 'ok' }) {
  if (!msg) return null;
  return <p role={tone === 'error' ? 'alert' : 'status'} className={`fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-lg ${tone === 'error' ? 'bg-[#d92b20] text-white' : 'bg-[var(--color-base)] text-cream'}`}>{msg}</p>;
}

/** Runs a server action, shows a short message, and refreshes the screen. */
export function useAct() {
  const router = useRouter();
  const [busy, setBusy] = useState(null);
  const [toast, setToast] = useState(null);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2600); return () => clearTimeout(t); }, [toast]);
  const act = async (key, fn, okMsg) => {
    setBusy(key);
    const r = await fn();
    setBusy(null);
    if (!r?.ok) setToast({ msg: r?.error ?? 'Something went wrong', tone: 'error' });
    else { if (okMsg) setToast({ msg: okMsg }); router.refresh(); }
    return r;
  };
  return { busy, act, toast: <Toast msg={toast?.msg} tone={toast?.tone} /> };
}
