'use client';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { CalendarCheck, CaretLeft, CaretRight, EnvelopeSimple, ForkKnife, MapPin, Moped, Phone, Receipt, ShoppingBag, Star, UserCircle, WhatsappLogo, X } from '@/global/components/icons';
import { Select } from '@/dashboard/components/Select';
import { Dish, rs } from '@/dashboard/waiter-and-cashier/components/ui';
import { SearchBox } from '@/dashboard/stock/components/kit';
import { card, chip, th } from '@/dashboard/stock/lib/styles';
import { customerAction } from '@/dashboard/business/lib/actions';
import { CUSTOMER_FILTERS, CUSTOMER_SORTS, SERVICE_NAME, initials, statusName } from '@/dashboard/business/lib/options';

const TZ = 'Asia/Karachi';
const day = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ }) : '—');
const dayTime = (iso) => (iso ? new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ }) : '');
const ago = (iso) => {
  if (!iso) return '—';
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400_000);
  return d < 0 ? 'Booked ahead' : d === 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 30 ? `${d} days ago` : d < 365 ? `${Math.round(d / 30)} mo ago` : `${Math.round(d / 365)} yr ago`;
};
const SERVICE_ICON = { dine_in: ForkKnife, pickup: ShoppingBag, delivery: Moped };
const waNumber = (p) => { const d = String(p ?? '').replace(/\D/g, ''); return d.startsWith('0') ? `92${d.slice(1)}` : d; };

/** Everyone who ordered or booked, found by phone (or account), with search, filters and a side panel per guest. */
export function CustomerBoard({ data, q: q0, filter, sort }) {
  const router = useRouter(), path = usePathname(), sp = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(q0);
  const [open, setOpen] = useState(null);
  const close = useCallback(() => setOpen(null), []);
  const first = useRef(true);
  const go = (patch) => {
    const p = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v && v !== 'all' && !(k === 'sort' && v === 'recent') && !(k === 'page' && v === 1) ? p.set(k, String(v)) : p.delete(k)));
    start(() => router.replace(`${path}${p.size ? `?${p}` : ''}`, { scroll: false }));
  };
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => go({ q: q.trim(), page: 1 }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const pages = Math.max(1, Math.ceil(data.matched / data.limit));

  return (
    <section aria-labelledby="guests" className={`${card} p-4`}>
      <h2 id="guests" className="sr-only">Customers</h2>
      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={q} onChange={setQ} placeholder="Name, phone or email" label="Find a customer" />
        <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]">
          {CUSTOMER_FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => go({ filter: k, page: 1 })} className={chip(filter === k)}>{l}</button>)}
        </div>
        <label className="ml-auto flex items-center gap-2 text-sm text-[#5f5f66]">Sort by
          <Select value={sort} onChange={(e) => go({ sort: e.target.value, page: 1 })} className="h-10 rounded-[10px] bg-white px-3 text-sm text-[#1f1f1f] ring-1 ring-[#e6e6e9]">
            {CUSTOMER_SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
        </label>
      </div>

      <div className={`mt-4 overflow-x-auto transition-opacity ${pending ? 'opacity-60' : ''}`}>
        <table className="w-full min-w-[760px] text-sm">
          <thead><tr className="bg-[#fdecea] text-left">
            {['Customer', 'Visits', 'Spent', 'Usually', 'Last seen', 'First seen'].map((h, i, a) => <th key={h} className={`${th} ${i === 0 ? 'rounded-l-[8px]' : ''} ${i === a.length - 1 ? 'rounded-r-[8px]' : ''} ${h === 'Spent' ? 'text-right' : ''}`}>{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-[#f0f0f2]">
            {data.list.map((c) => (
              <tr key={c.key} className="cursor-pointer hover:bg-[#f8f8f9]" onClick={() => setOpen(c)}>
                <td className="px-3 py-3">
                  <button type="button" onClick={(e) => { e.stopPropagation(); setOpen(c); }} className="flex items-center gap-3 text-left">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#fbf3e1] text-xs font-bold text-[#8a6a12]">{initials(c.name)}</span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-semibold">{c.name}{c.registered ? <UserCircle weight="fill" className="size-4 text-[#2453a6]" aria-label="Has an account" /> : null}</span>
                      <span className="block text-xs text-[#5f5f66]">{c.phone || c.email || 'No phone'}</span>
                    </span>
                  </button>
                </td>
                <td className="px-3 py-3">
                  <span className="font-semibold">{c.orders}</span> <span className="text-[#5f5f66]">{c.orders === 1 ? 'order' : 'orders'}</span>
                  {c.bookings ? <span className="block text-xs text-[#5f5f66]">{c.bookings} {c.bookings === 1 ? 'booking' : 'bookings'}</span> : null}
                </td>
                <td className="px-3 py-3 text-right font-semibold">{rs(c.spent)}</td>
                <td className="px-3 py-3">
                  <span className="flex flex-wrap gap-1">{c.services.length ? c.services.map((s) => { const I = SERVICE_ICON[s] ?? Receipt; return <span key={s} className="inline-flex items-center gap-1 rounded-full bg-[#f0f0f2] px-2 py-0.5 text-xs text-[#3a3a3e]"><I className="size-3.5" aria-hidden />{SERVICE_NAME[s]}</span>; }) : <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f0f2] px-2 py-0.5 text-xs text-[#3a3a3e]"><CalendarCheck className="size-3.5" aria-hidden />Bookings</span>}</span>
                </td>
                <td className="px-3 py-3"><span className="block">{ago(c.last)}</span>{c.branch ? <span className="block text-xs text-[#8e8e95]">{c.branch}</span> : null}</td>
                <td className="px-3 py-3 text-[#5f5f66]">{day(c.first)}</td>
              </tr>
            ))}
            {!data.list.length ? <tr><td colSpan={6} className="px-3 py-12 text-center text-[#5f5f66]">{data.total ? 'Nobody matches. Try another name, number or filter.' : 'No customers yet. Everyone who orders or books with a phone number shows up here.'}</td></tr> : null}
          </tbody>
        </table>
      </div>

      {data.matched > data.limit ? (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3 text-sm text-[#5f5f66]">
          <span>{(data.page - 1) * data.limit + 1} to {Math.min(data.matched, data.page * data.limit)} of {data.matched}</span>
          <span className="flex gap-2">
            <button type="button" disabled={data.page <= 1} onClick={() => go({ page: data.page - 1 })} className="grid size-9 place-items-center rounded-[8px] ring-1 ring-[#e6e6e9] hover:bg-[#f5f5f6] disabled:opacity-40" aria-label="Page before"><CaretLeft className="size-4" /></button>
            <button type="button" disabled={data.page >= pages} onClick={() => go({ page: data.page + 1 })} className="grid size-9 place-items-center rounded-[8px] ring-1 ring-[#e6e6e9] hover:bg-[#f5f5f6] disabled:opacity-40" aria-label="Next page"><CaretRight className="size-4" /></button>
          </span>
        </nav>
      ) : null}

      {open ? <CustomerPanel person={open} onClose={close} /> : null}
    </section>
  );
}

/** Side panel: one guest's totals, favourite dishes and every visit. */
function CustomerPanel({ person, onClose }) {
  const [c, setC] = useState(null);
  const [err, setErr] = useState('');
  const box = useRef(null);
  useEffect(() => {
    let live = true;
    customerAction(person.key).then((r) => { if (!live) return; if (r.ok) setC(r.data); else setErr(r.error); });
    return () => { live = false; };
  }, [person.key]);
  useEffect(() => {
    const prev = document.activeElement;
    box.current?.focus();
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); prev?.focus?.(); };
  }, [onClose]);
  const p = c ?? person;
  const avg = c && c.orders ? c.spent / c.orders : null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={p.name}>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[#2a0509]/60" />
      <aside ref={box} tabIndex={-1} className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col bg-white shadow-2xl outline-none">
        <header className="bg-[var(--color-base)] px-6 pb-5 pt-5 text-cream">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-cream text-base font-bold text-[var(--color-base)]">{initials(p.name)}</span>
              <span className="min-w-0"><span className="block truncate text-xl font-bold">{p.name}</span><span className="block text-sm text-blush">{p.registered ? 'Has an account' : 'Known by phone'} · since {day(p.first)}</span></span>
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-full text-cream hover:bg-raise"><X className="size-5" /></button>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {p.phone ? <a href={`tel:${p.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-sm font-semibold text-cream ring-1 ring-cream/40 hover:bg-raise"><Phone className="size-4" aria-hidden />{p.phone}</a> : null}
            {p.phone ? <a href={`https://wa.me/${waNumber(p.phone)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#1c7549] px-3 text-sm font-semibold text-white hover:bg-[#155c39]"><WhatsappLogo weight="fill" className="size-4" aria-hidden />WhatsApp</a> : null}
            {p.email ? <a href={`mailto:${p.email}`} className="inline-flex h-9 min-w-0 items-center gap-1.5 rounded-[8px] px-3 text-sm font-semibold text-cream ring-1 ring-cream/40 hover:bg-raise"><EnvelopeSimple className="size-4 shrink-0" aria-hidden /><span className="truncate">{p.email}</span></a> : null}
          </div>
        </header>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5 [scrollbar-width:thin]">
          {err ? <p role="alert" className="rounded-[8px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#b82118]">{err}</p> : null}
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[['Spent', rs(p.spent)], ['Orders', p.orders], ['Average', avg ? rs(avg) : '—']].map(([l, v]) => (
              <div key={l} className="rounded-[10px] bg-[#f8f8f9] px-2 py-3"><dt className="text-xs text-[#5f5f66]">{l}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>
            ))}
          </dl>
          {!c && !err ? <p className="text-sm text-[#8e8e95]" role="status">Loading visits…</p> : null}
          {c ? (
            <>
              {c.rating != null ? <p className="flex items-center gap-2 text-sm"><Star weight="fill" className="size-4 text-[#e0a100]" aria-hidden /><span className="font-semibold">{c.rating}</span><span className="text-[#5f5f66]">from {c.ratings} meal {c.ratings === 1 ? 'rating' : 'ratings'}</span></p> : null}
              {c.favourites.length ? (
                <section aria-labelledby="fav">
                  <h3 id="fav" className="mb-2.5 text-sm font-semibold">Orders most</h3>
                  <ul className="space-y-2">{c.favourites.map((f) => <li key={f.name} className="flex items-center gap-3 text-sm"><Dish src={f.image} size={32} /><span className="flex-1 truncate">{f.name}</span><span className="text-[#5f5f66]">{f.qty}×</span></li>)}</ul>
                </section>
              ) : null}
              {c.addresses.length ? (
                <section aria-labelledby="addr">
                  <h3 id="addr" className="mb-2 text-sm font-semibold">Delivery addresses</h3>
                  <ul className="space-y-1.5">{c.addresses.map((a, i) => <li key={i} className="flex gap-2 text-sm"><MapPin className="mt-0.5 size-4 shrink-0 text-[#5f5f66]" aria-hidden /><span><span className="font-medium">{a.label}</span> <span className="text-[#5f5f66]">{a.line}</span></span></li>)}</ul>
                </section>
              ) : null}
              <section aria-labelledby="hist">
                <h3 id="hist" className="mb-2 text-sm font-semibold">Visits</h3>
                <ol className="relative space-y-3 border-l-2 border-[#f0f0f2] pl-4">
                  {c.history.map((h) => {
                    const [st, tone] = statusName(h.status);
                    const I = h.kind === 'booking' ? CalendarCheck : SERVICE_ICON[h.service] ?? Receipt;
                    return (
                      <li key={`${h.kind}-${h.id}`} className="relative">
                        <span aria-hidden className="absolute -left-[23px] top-1 grid size-3.5 place-items-center rounded-full bg-white ring-2 ring-[#d92b20]" />
                        <div className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="flex items-center gap-1.5 text-sm font-semibold"><I className="size-4 text-[#5f5f66]" aria-hidden />{h.kind === 'booking' ? `Booking #${h.no}` : `Order #${h.no}`}<span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{st}</span></span>
                            <span className="block text-xs text-[#5f5f66]">{dayTime(h.at)}{h.branch ? ` · ${h.branch}` : ''}{h.service ? ` · ${SERVICE_NAME[h.service]}` : ''}</span>
                            {h.detail ? <span className="mt-0.5 block text-xs text-[#8e8e95]">{h.detail}</span> : null}
                          </span>
                          {h.kind === 'order' ? <span className="whitespace-nowrap text-sm font-semibold">{rs(h.total)}</span> : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
