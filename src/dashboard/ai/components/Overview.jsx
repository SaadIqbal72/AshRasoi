'use client';
import Link from 'next/link';
import { useState } from 'react';
import { CalendarCheck, ChatCircleDots, Confetti, Headset, Pause, Play, Star, BookOpen, TreeStructure } from '@/global/components/icons';
import { switchAction } from '@/dashboard/ai/lib/actions';
import { useAct } from '@/dashboard/waiter-and-cashier/components/ui';
import { BookingCard, CHANNEL, ChannelIcon, StatusChip, Switch, barGhost, barRed, card, time } from './bits';

export const SKILLS = [
  ['book_table', 'Book a table', 'Checks free tables, then confirms', CalendarCheck],
  ['plan_event', 'Plan an event', 'Takes the date, guests and package', Confetti],
  ['share_ratings', 'Share meal ratings', 'Tells guests what others liked', Star],
  ['answer_menu', 'Answer about the menu', 'Price, spice level and portions', BookOpen],
  ['ask_rating', 'Ask for a rating', 'Messages guests 2 hours after they pay', ChatCircleDots],
  ['call_person', 'Call in a person', 'Complaints, allergies and big parties', Headset],
];

/** Pause Bell and Open workflow, for the top bar. */
export function OverviewButtons({ paused, canEdit }) {
  const { busy, act, toast } = useAct();
  return (
    <>
      <button type="button" disabled={!canEdit || busy} title={canEdit ? undefined : 'Only owners and managers'} onClick={() => act('pause', () => switchAction('paused', !paused), paused ? 'Bell is answering again' : 'Bell is paused')} className={`${barGhost} disabled:opacity-50`}>
        {paused ? <Play className="size-4" /> : <Pause className="size-4" />}{paused ? 'Start Bell' : 'Pause Bell'}
      </button>
      <Link href="/dashboard/ai/workflow" className={barRed}><TreeStructure className="size-4" />Open workflow</Link>
      {toast}
    </>
  );
}

export function Hero({ kpi, live, paused }) {
  const chat = live?.chat;
  return (
    <section className="grid overflow-hidden rounded-[12px] bg-[linear-gradient(110deg,#560d13_0%,#4a0a10_45%,#3a070c_100%)] text-cream lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="relative grid gap-6 p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_300px] md:items-center xl:grid-cols-[minmax(0,1fr)_390px] xl:py-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-raise px-3 py-1.5 text-sm"><span className={`size-2 rounded-full ${paused ? 'bg-gold' : 'bg-[#3e9a66]'}`} />{paused ? 'Paused, guests are asked to call' : 'Online, connected to n8n'}</span>
          <h2 className="mt-5 text-[2.25rem] font-semibold leading-[1.1] tracking-[-0.02em] text-white">{kpi.booked ? `Bell booked ${kpi.booked} ${kpi.booked === 1 ? 'table' : 'tables'} for you today` : 'Bell is ready for your guests'}</h2>
          <p className="mt-3 max-w-[440px] text-blush">It chats with guests, books tables and events, and tells them which meals others rate best.</p>
          <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
            <div><dt className="sr-only">Reply time</dt><dd className="text-2xl font-semibold text-white">{kpi.replyMs ? `${Math.max(1, Math.round(kpi.replyMs / 1000))} s` : '—'}</dd><dd className="text-xs text-blush">to reply</dd></div>
            <div><dt className="sr-only">Solved</dt><dd className="text-2xl font-semibold text-white">{kpi.solved == null ? '—' : `${kpi.solved}%`}</dd><dd className="text-xs text-blush">solved without staff</dd></div>
            <div><dt className="sr-only">Always on</dt><dd className="text-2xl font-semibold text-white">24/7</dd><dd className="text-xs text-blush">always on</dd></div>
          </dl>
        </div>
        <div aria-hidden className="relative mx-auto hidden size-[300px] place-items-center md:grid xl:size-[390px]">
          <span className="absolute inset-0 rounded-full bg-[#5c1218]" />
          <span className="absolute inset-[13%] rounded-full bg-[#741c22]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/bell.svg" alt="" width={326} height={402} className="relative h-[104%] w-auto max-w-none drop-shadow-[0_16px_28px_rgba(0,0,0,0.35)]" />
        </div>
      </div>
      <div className="m-4 flex min-h-[280px] flex-col rounded-[10px] bg-white p-4 text-[#1f1f1f]">
        {chat ? (
          <>
            <div className="flex items-center gap-2"><ChannelIcon channel={chat.channel} /><span className="flex-1 truncate font-semibold">{chat.name}</span><span className="rounded-full bg-[#e3f4eb] px-2 py-0.5 text-xs text-[#1c7549]">Live</span></div>
            <div className="mt-4 flex flex-1 flex-col justify-end gap-2 text-sm">
              {live.messages.map((m, i) => m.card?.type === 'booking' ? <BookingCard key={i} card={m.card} /> : (
                <p key={i} className={`max-w-[85%] rounded-[10px] px-3 py-2 ${m.from === 'guest' ? 'self-end bg-[#d92b20] text-white' : 'self-start bg-[#f5f5f6] ring-1 ring-[#e6e6e9]'}`}>{m.text}</p>
              ))}
            </div>
          </>
        ) : <p className="m-auto max-w-[220px] text-center text-sm text-[#5f5f66]">The newest chat shows here as soon as a guest writes to Bell.</p>}
      </div>
    </section>
  );
}

export function Skills({ skills, counts, canEdit }) {
  const [on, setOn] = useState(skills ?? {});
  const { act, toast } = useAct();
  const flip = async (key, v) => {
    setOn((s) => ({ ...s, [key]: v }));
    const r = await act(key, () => switchAction(key, v), v ? 'Bell offers it again' : 'Bell stops offering it');
    if (!r?.ok) setOn((s) => ({ ...s, [key]: !v }));
  };
  return (
    <section aria-labelledby="skills" className={`${card} p-5`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="skills" className="text-lg font-semibold">What Bell can do</h2><p className="text-sm text-[#5f5f66]">Turn a skill off and Bell stops offering it</p></div>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {SKILLS.map(([key, title, text, I]) => (
          <li key={key} className="flex items-center gap-3 rounded-[10px] p-3.5 ring-1 ring-[#e6e6e9]">
            <span className="grid size-10 shrink-0 place-items-center rounded-[8px] bg-[#fdecea] text-[#d92b20]"><I className="size-5" aria-hidden /></span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-[#5f5f66]">{text}</span><span className="block text-xs font-semibold text-[#1c7549]">{counts?.[key] ?? 0} today</span></span>
            <Switch on={on[key] !== false} onChange={(v) => flip(key, v)} label={title} disabled={!canEdit} />
          </li>
        ))}
      </ul>
      {toast}
    </section>
  );
}

const RING = { whatsapp: '#1c7549', website: '#d92b20', qr_menu: '#f0803c' };
export function Channels({ channels }) {
  const total = Object.values(channels ?? {}).reduce((a, b) => a + Number(b), 0);
  const parts = Object.keys(CHANNEL).map((k) => [k, Number(channels?.[k] ?? 0)]);
  let at = 0;
  const C = 2 * Math.PI * 42;
  return (
    <section aria-labelledby="where" className={`${card} p-5`}>
      <h2 id="where" className="text-lg font-semibold">Where guests write</h2>
      <div className="mt-4 flex items-center gap-6">
        <svg viewBox="0 0 100 100" className="size-36 shrink-0 -rotate-90" role="img" aria-label={`${total} chats today`}>
          <circle cx="50" cy="50" r="42" fill="none" stroke="#f0f0f2" strokeWidth="12" />
          <defs><mask id="ai-channels-sweep"><circle className="chart-sweep" cx="50" cy="50" r="42" fill="none" stroke="#fff" strokeWidth="16" pathLength={1} /></mask></defs>
          <g mask="url(#ai-channels-sweep)">
            {total ? parts.map(([k, n]) => { const len = (n / total) * C; const el = <circle key={k} cx="50" cy="50" r="42" fill="none" stroke={RING[k]} strokeWidth="12" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-at} />; at += len; return el; }) : null}
          </g>
          <text x="50" y="50" transform="rotate(90 50 50)" textAnchor="middle" fontSize="18" fontWeight="600" fill="#1f1f1f">{total}</text>
          <text x="50" y="64" transform="rotate(90 50 50)" textAnchor="middle" fontSize="7" fill="#5f5f66">chats today</text>
        </svg>
        <ul className="flex-1 space-y-2 text-sm">
          {parts.map(([k, n]) => <li key={k} className="flex items-center gap-2"><span className="size-2.5 rounded-[2px]" style={{ background: RING[k] }} /><span className="flex-1">{CHANNEL[k][0] === 'Website' ? 'Website chat' : CHANNEL[k][0]}</span><span className="font-semibold">{total ? Math.round((n / total) * 100) : 0}%</span></li>)}
        </ul>
      </div>
      <ul className="mt-5 space-y-2.5 border-t border-[#e6e6e9] pt-4 text-sm">
        {[['whatsapp', !!process.env.NEXT_PUBLIC_BELL_WHATSAPP], ['website', true], ['qr_menu', true]].map(([k, ok]) => (
          <li key={k} className="flex items-center gap-2"><ChannelIcon channel={k} /><span className="flex-1">{CHANNEL[k][0] === 'Website' ? 'Website chat' : CHANNEL[k][0]}</span><span className={ok ? 'text-[#5f5f66]' : 'text-[#8e8e95]'}>{ok ? 'Connected' : 'Through n8n'}</span></li>
        ))}
      </ul>
    </section>
  );
}

export function LatestWork({ rows }) {
  return (
    <section aria-labelledby="latest">
      <h2 id="latest" className="mb-3 text-lg font-semibold">Latest work</h2>
      <div className={`${card} overflow-x-auto p-3`}>
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead><tr className="bg-[#fdecea] text-xs text-[#b82118]"><th className="rounded-l-[8px] px-3 py-2.5 font-semibold">Time</th><th className="px-3 font-semibold">Guest</th><th className="px-3 font-semibold">Where</th><th className="px-3 font-semibold">What Bell did</th><th className="px-3 font-semibold">Result</th><th className="rounded-r-[8px] px-3"><span className="sr-only">Open</span></th></tr></thead>
          <tbody className="divide-y divide-[#f0f0f2]">
            {rows.length ? rows.map((r, i) => (
              <tr key={i}>
                <td className="px-3 py-3.5">{time(r.at)}</td>
                <td className="px-3 font-semibold">{r.guest}</td>
                <td className="px-3">{CHANNEL[r.channel]?.[0] ?? 'Website'}</td>
                <td className="px-3">{r.did}</td>
                <td className="px-3"><StatusChip status={r.result} result icon /></td>
                <td className="px-3 text-right"><Link href={`/dashboard/ai/conversations?chat=${encodeURIComponent(r.chatId)}`} className="inline-flex h-9 items-center rounded-[8px] px-3 text-sm font-semibold ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]">Open chat</Link></td>
              </tr>
            )) : <tr><td colSpan={6} className="px-3 py-8 text-center text-[#5f5f66]">Nothing yet today. Bell's work shows here as guests write.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
