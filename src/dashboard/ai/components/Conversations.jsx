'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowSquareOut, CalendarBlank, ChatCircleText, ChatsCircle, Download, HandPalm, PaperPlaneTilt, Robot, Star } from '@/global/components/icons';
import { replyAction, takeOverAction } from '@/dashboard/ai/lib/actions';
import { FILTERS } from '@/dashboard/ai/lib/options';
import { useAct, useLiveRefresh } from '@/dashboard/waiter-and-cashier/components/ui';
import { BellFace, BookingCard, ChannelIcon, StatusChip, barGhost, card, initials, time } from './bits';

const RUN_ICON = { chat_model: ChatCircleText, check_tables: CalendarBlank, read_ratings: Star, book_table: CalendarBlank, reply: PaperPlaneTilt, alert_staff: HandPalm };

/** Export for the top bar: the chats on screen as a CSV file. */
export function ExportButton({ chats }) {
  const csv = () => {
    const rows = [['Time', 'Guest', 'Phone', 'Where', 'Status', 'Last message'], ...chats.map((c) => [new Date(c.lastAt).toLocaleString('en-GB', { timeZone: 'Asia/Karachi' }), c.name, c.phone ?? '', c.channel, c.status, c.last ?? ''])];
    const blob = new Blob([rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'bell-conversations.csv' });
    a.click(); URL.revokeObjectURL(a.href);
  };
  return <button type="button" onClick={csv} className={barGhost}><Download className="size-4" />Export</button>;
}

export function Tabs({ filter, counts, q }) {
  return (
    <nav aria-label="Filter chats" className="inline-flex flex-wrap gap-1 rounded-full bg-white p-1.5 ring-1 ring-[#e6e6e9]">
      {FILTERS.map(([id, label]) => {
        const on = filter === id;
        const qs = new URLSearchParams({ ...(id !== 'all' ? { filter: id } : {}), ...(q ? { q } : {}) });
        return (
          <Link key={id} href={`/dashboard/ai/conversations${qs.size ? `?${qs}` : ''}`} aria-current={on ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm ${on ? 'bg-[#fdecea] font-semibold text-[#b82118]' : 'text-[#3a3a3e] hover:bg-[#f5f5f6]'}`}>
            {id === 'all' ? <ChatsCircle className="size-4" aria-hidden /> : null}{label}
            {on && counts?.[id] != null ? <span className="grid min-w-6 place-items-center rounded-full bg-[#d92b20] px-1.5 text-xs font-bold text-white">{counts[id]}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function ChatList({ chats, selected, filter, q }) {
  const href = (id) => { const p = new URLSearchParams({ ...(filter !== 'all' ? { filter } : {}), ...(q ? { q } : {}), chat: id }); return `/dashboard/ai/conversations?${p}`; };
  return (
    <section aria-label="Chats" className={`${card} p-2`}>
      {!chats.length ? <p className="px-4 py-10 text-center text-sm text-[#5f5f66]">No chats here yet.</p> : null}
      <ul className="space-y-1">
        {chats.map((c) => (
          <li key={c.id}>
            <Link href={href(c.id)} aria-current={selected === c.id ? 'true' : undefined} className={`flex gap-3 rounded-[10px] px-3 py-3 ${selected === c.id ? 'bg-[#fdecea]' : 'hover:bg-[#f5f5f6]'}`}>
              <span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-[#fdecea] text-sm font-semibold text-[#b82118]">{initials(c.name)}<span className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-white"><ChannelIcon channel={c.channel} className="size-3" /></span></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2"><span className="truncate text-sm font-semibold">{c.name}</span><span className="shrink-0 text-xs text-[#5f5f66]">{time(c.lastAt)}</span></span>
                <span className="block truncate text-xs text-[#5f5f66]">{c.last}</span>
                <span className="mt-1.5 block"><StatusChip status={c.status} /></span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ChatView({ data }) {
  useLiveRefresh(8000);
  const { busy, act, toast } = useAct();
  const [text, setText] = useState('');
  if (!data) return <section className={`${card} grid min-h-[420px] place-items-center p-6 text-sm text-[#5f5f66]`}>Pick a chat on the left.</section>;
  const c = data.chat;
  const mine = c.takenOverByMe, someone = c.takenOver && !mine;
  const send = async (e) => { e.preventDefault(); const r = await act('send', () => replyAction(c.id, text), 'Sent'); if (r?.ok) setText(''); };
  return (
    <section aria-label={`Chat with ${c.name}`} className={`${card} flex min-h-[560px] flex-col overflow-hidden`}>
      <header className="flex items-center gap-3 border-b border-[#e6e6e9] px-5 py-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#fdecea] text-sm font-semibold text-[#b82118]">{initials(c.name)}</span>
        <div className="min-w-0 flex-1"><p className="truncate text-lg font-semibold">{c.name}</p><p className="truncate text-sm text-[#5f5f66]">{{ whatsapp: 'WhatsApp', website: 'Website chat', qr_menu: 'QR menu' }[c.channel]}{c.phone ? `, ${c.phone}` : ''}</p></div>
        {mine ? <button type="button" disabled={!!busy} onClick={() => act('back', () => takeOverAction(c.id, false), 'Bell answers again')} className="inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-semibold ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]"><Robot className="size-4" />Give back to Bell</button>
          : <button type="button" disabled={!!busy || someone} title={someone ? 'Someone else is writing' : undefined} onClick={() => act('take', () => takeOverAction(c.id, true), 'You are writing now')} className="inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-semibold ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6] disabled:opacity-50"><HandPalm className="size-4" />Take over</button>}
      </header>
      <ol className="flex flex-1 flex-col gap-3 overflow-y-auto bg-[#f5f5f6] px-5 py-5">
        {data.messages.map((m) => (
          <li key={m.id} className={`flex flex-col ${m.from === 'guest' ? 'items-end' : 'items-start'}`}>
            {m.card?.type === 'booking' ? <span className="flex items-end gap-2"><BellFace size={28} /><BookingCard card={m.card} /></span> : null}
            <span className={`flex items-end gap-2 ${m.card?.type === 'booking' ? 'mt-2' : ''}`}>
              {m.from !== 'guest' && m.card?.type !== 'booking' ? (m.from === 'bell' ? <BellFace size={28} /> : <span className="grid size-7 place-items-center rounded-full bg-[var(--color-base)] text-[10px] font-semibold text-cream">You</span>) : null}
              <span className={`max-w-[440px] rounded-[10px] px-4 py-2.5 text-sm ${m.from === 'guest' ? 'bg-[#d92b20] text-white' : m.from === 'staff' ? 'bg-[var(--color-base)] text-cream' : 'bg-white ring-1 ring-[#e6e6e9]'}`}>{m.text}</span>
            </span>
            <span className={`mt-1 text-xs text-[#5f5f66] ${m.from === 'guest' ? '' : 'pl-9'}`}>{time(m.at)}</span>
          </li>
        ))}
      </ol>
      {mine ? (
        <form onSubmit={send} className="flex gap-2 border-t border-[#e6e6e9] p-3">
          <label htmlFor="reply" className="sr-only">Your message</label>
          <input id="reply" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder="Write to the guest" className="h-11 flex-1 rounded-[8px] border border-[#d5d5da] px-3 text-sm outline-none focus:border-[var(--color-base)]" />
          <button disabled={busy === 'send' || !text.trim()} className="inline-flex h-11 items-center gap-2 rounded-[8px] bg-[#d92b20] px-4 text-sm font-semibold text-white hover:bg-[#b82118] disabled:opacity-60"><PaperPlaneTilt className="size-4" />Send</button>
        </form>
      ) : <p className="flex items-center gap-3 border-t border-[#e6e6e9] px-5 py-4 text-sm text-[#3a3a3e]"><BellFace size={28} />{someone ? 'Someone from the team is writing in this chat.' : 'Bell replies on its own. Take over to write yourself.'}</p>}
      {toast}
    </section>
  );
}

export function WhatBellDid({ runs, n8nUrl }) {
  return (
    <section aria-labelledby="did" className={`${card} p-5`}>
      <h2 id="did" className="text-lg font-semibold">What Bell did</h2>
      {runs?.length ? (
        <ol className="relative mt-4 space-y-4 before:absolute before:bottom-3 before:left-4 before:top-3 before:w-px before:bg-[#e3f4eb]">
          {runs.map((r, i) => { const I = RUN_ICON[r.tool] ?? ChatCircleText; return (
            <li key={i} className="relative flex gap-3"><span className={`grid size-8 shrink-0 place-items-center rounded-full ${r.ok ? 'bg-[#e3f4eb] text-[#1c7549]' : 'bg-[#fdecea] text-[#b82118]'}`}><I className="size-4" aria-hidden /></span><span><span className="block text-sm">{r.title}</span>{r.detail ? <span className="block text-xs text-[#5f5f66]">{r.detail}</span> : null}</span></li>
          ); })}
        </ol>
      ) : <p className="mt-3 text-sm text-[#5f5f66]">Nothing yet.</p>}
      {n8nUrl ? <a href={n8nUrl} target="_blank" rel="noreferrer" className="mt-5 flex h-10 items-center justify-center gap-2 rounded-[8px] text-sm font-semibold ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6]"><ArrowSquareOut className="size-4" />Open run in n8n</a> : null}
    </section>
  );
}

const rs = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;
export function AboutGuest({ guest }) {
  const rows = guest ? [['Visits', guest.visits], ['Spent so far', rs(guest.spent)], ['Last visit', guest.lastVisit ? new Date(guest.lastVisit).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Asia/Karachi' }) : 'Not yet'], ['Likes', guest.likes ?? '—']] : null;
  return (
    <section aria-labelledby="about" className={`${card} p-5`}>
      <h2 id="about" className="text-lg font-semibold">About the guest</h2>
      {rows ? <dl className="mt-4 space-y-3 text-sm">{rows.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-[#5f5f66]">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
        : <p className="mt-3 text-sm text-[#5f5f66]">No phone number in this chat, so we cannot match past visits.</p>}
    </section>
  );
}
