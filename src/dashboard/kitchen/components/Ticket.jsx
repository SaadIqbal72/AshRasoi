'use client';
import { Check, CookingPot, NoteBlank, Plus } from '@/global/components/icons';
import { setStatusAction } from '@/dashboard/waiter-and-cashier/lib/actions';
import { BTN } from '@/dashboard/waiter-and-cashier/components/OrderBits';
import { SERVICE, at, timing } from '@/dashboard/waiter-and-cashier/components/ui';
import { clock, isOut, outAt } from '@/dashboard/kitchen/lib/kitchen';

/** What happened to a ticket that went out. */
const GONE = { served: 'Served', on_the_way: 'With the rider', delivered: 'Delivered' };

/** Colour of the ticket head: new, late, waiting to start, cooking, ready. */
function headTone(o, late) {
  if (isOut(o)) return 'bg-[#dcebe1] text-[#1f4d35]';
  if (o.status === 'new') return 'bg-[#fdecea] text-[#b82118]';
  if (late) return 'bg-[#d92b20] text-white';
  if (o.status === 'ready') return 'bg-[#1c7549] text-white';
  if (o.status === 'cooking') return 'bg-[var(--color-base)] text-cream';
  return 'bg-[#fff1d1] text-[#855300]';
}

/**
 * One kitchen ticket. The big clock counts from when the guest ordered (on Ready: from when it was ready).
 * Cooks tick dishes off as they plate them; ticks stay on this device only.
 */
export function Ticket({ o, now, ticked = [], onTick, act, busy, fresh }) {
  const t = timing(o, now);
  const [label, Icon] = SERVICE[o.service] ?? SERVICE.dine_in;
  const readyAt = o.events?.ready?.at;
  const since = new Date(o.status === 'ready' && readyAt ? readyAt : o.placedAt).getTime();
  const out = isOut(o);
  const late = !out && t.late;
  const soon = !late && ['accepted', 'cooking'].includes(o.status) && t.left <= 3;
  const name = o.table ? `Table ${o.table}` : `Order ${o.no}`;
  const canTick = ['accepted', 'cooking'].includes(o.status);
  const done = o.items.filter((i) => ticked.includes(i.id)).length;
  const allDone = o.items.length > 0 && done === o.items.length;
  const go = (status, msg, m) => act(`${o.id}:${status ?? 'time'}`, () => setStatusAction(o.id, status, m), msg);
  const b = (k) => busy === `${o.id}:${k}`;
  const gone = o.status === 'served' && o.service === 'pickup' ? 'Picked up' : GONE[o.status];
  const left = out ? gone : o.status === 'new' ? 'Not accepted yet' : o.status === 'ready' ? 'Waiting to go' : late ? `${-t.left} min over` : t.left <= 1 ? 'Any minute' : `${t.left} min left`;

  return (
    <article suppressHydrationWarning aria-label={`${name}, ${left}`} className={`overflow-hidden rounded-[12px] ${out ? '' : 'bg-white'} ${out ? 'bg-[#f2f8f4] ring-1 ring-[#cfe3d6]' : late ? 'ring-2 ring-[#d92b20]' : fresh ? 'ring-2 ring-gold shadow-[0_0_0_4px_rgb(212_175_55/.25)]' : 'ring-1 ring-[#e6e6e9]'}`}>
      <header className={`px-3 py-2.5 ${headTone(o, late)}`}>
        {/* line 1: who, how and the clock; line 2: order details and time left, so neither is squeezed in a narrow lane */}
        <div className="flex items-center gap-2">
          <span className="font-display text-[1.375rem] leading-none">{o.table ? `T${o.table}` : `#${o.no}`}</span>
          <span className="inline-flex min-w-0 items-center gap-1 truncate rounded-full bg-black/10 px-2 py-0.5 text-[11px] font-semibold"><Icon weight="bold" className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{label}{o.guests ? `, ${o.guests} guests` : ''}</span></span>
          {fresh ? <span className="shrink-0 rounded-full bg-gold px-1.5 text-[10px] font-bold text-ink">Just in</span> : null}
          <span suppressHydrationWarning className="ml-auto shrink-0 font-mono text-[1.0625rem] font-bold leading-none tabular-nums">{out ? at(outAt(o)) : clock(now - since)}</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-2 text-[11px]">
          <span className="min-w-0 flex-1 truncate opacity-80">{o.table ? `Order ${o.no}` : o.customer ?? `Order ${o.no}`}, {at(o.placedAt)}{o.channel === 'qr_table' ? ', by QR' : o.channel === 'website' ? ', website' : ''}</span>
          <span className="shrink-0 font-semibold opacity-90">{left}</span>
        </div>
      </header>
      {canTick ? <div aria-hidden className="h-1 bg-[#f0f0f2]"><span className={`block h-full ${late ? 'bg-[#d92b20]' : soon ? 'bg-[#f0803c]' : 'bg-gold'}`} suppressHydrationWarning style={{ width: `${t.progress * 100}%` }} /></div> : null}

      <ul className={`divide-y divide-dashed px-3 ${out ? 'divide-[#cfe3d6]' : 'divide-[#e6e6e9]'}`}>
        {o.items.map((i) => {
          const on = ticked.includes(i.id);
          const row = (
            <>
              {canTick ? <span aria-hidden className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-[4px] border-2 ${on ? 'border-[#1c7549] bg-[#1c7549] text-white' : 'border-[#d5d5da]'}`}>{on ? <Check weight="bold" className="size-2.5" /> : null}</span> : null}
              <span className={`w-6 shrink-0 text-[13px] font-bold ${on ? 'text-[#8e8e95]' : 'text-[var(--color-base)]'}`}>{i.quantity}×</span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[13px] font-semibold leading-snug ${on ? 'text-[#8e8e95] line-through' : ''}`}>{i.name}</span>
                {i.options ? <span className={`block text-[11px] font-medium ${on ? 'text-[#8e8e95]' : 'text-[#b82118]'}`}>{i.options}</span> : null}
              </span>
            </>
          );
          return (
            <li key={i.id}>
              {canTick
                ? <button type="button" role="checkbox" aria-checked={on} onClick={() => onTick(o.id, i.id)} className="flex w-full items-start gap-2 py-2 text-left hover:bg-black/[.03]">{row}</button>
                : <div className="flex items-start gap-2 py-2">{row}</div>}
            </li>
          );
        })}
      </ul>
      {o.note ? <p className="mx-3 mb-1 flex gap-1.5 rounded-[6px] bg-[#fbf3e1] px-2.5 py-1.5 text-[11px] font-medium text-[#6b520e]"><NoteBlank weight="fill" className="mt-px size-3.5 shrink-0" aria-hidden />{o.note}</p> : null}

      {out ? null : <footer className="space-y-2 border-t border-[#f0f0f2] px-3 py-2.5">
        <span className="block text-[11px] text-[#5f5f66]">{canTick ? <><strong className={allDone ? 'text-[#1c7549]' : 'text-[#1f1f1f]'}>{done} of {o.items.length}</strong> done</> : `${o.items.reduce((x, i) => x + i.quantity, 0)} items`}</span>
        <span className="grid grid-cols-2 gap-1.5 [&>button]:w-full [&>button:only-child]:col-span-2 [&>button]:whitespace-nowrap [&>button]:h-8 [&>button]:px-2 [&>button]:text-[13px]">
          {o.status === 'new' ? <>
            <button disabled={b('cancelled')} onClick={() => go('cancelled', `${name} rejected`)} className={BTN.red}>Reject</button>
            <button disabled={b('accepted')} onClick={() => go('accepted', `${name} accepted`)} className={BTN.green}>Accept</button>
          </> : null}
          {o.status === 'accepted' ? <>
            <button disabled={b('ready')} onClick={() => go('ready', `${name} ready`)} className={BTN.line}>Ready</button>
            <button disabled={b('cooking')} onClick={() => go('cooking', `${name} on the fire`)} className={BTN.gold}><CookingPot weight="fill" className="size-4 xl:hidden 2xl:block" />Start cooking</button>
          </> : null}
          {o.status === 'cooking' ? <>
            <button disabled={b('time')} onClick={() => go(null, `${name}: 5 more minutes`, 5)} className={BTN.line} title="Tell the floor it needs 5 more minutes"><Plus weight="bold" className="size-3.5" />5 min</button>
            <button disabled={b('ready')} onClick={() => go('ready', `${name} ready`)} className={allDone ? BTN.green : BTN.dark}><Check weight="bold" className="size-4" />Mark ready</button>
          </> : null}
          {o.status === 'ready' ? (o.service === 'delivery'
            ? <button disabled={b('on_the_way')} onClick={() => go('on_the_way', `${name} sent with the rider`)} className={BTN.line}>Rider took it</button>
            : <button disabled={b('served')} onClick={() => go('served', o.service === 'dine_in' ? `${name} served` : `${name} picked up`)} className={BTN.line}>{o.service === 'dine_in' ? 'Served' : 'Picked up'}</button>) : null}
        </span>
      </footer>}
    </article>
  );
}
