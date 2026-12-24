'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowCounterClockwise, ArrowRight, BellSimple, Microphone, PaperPlaneRight, WhatsappLogo } from '@/global/components/icons';

export function BellIcon({ size = 44 }) {
  return <span className="grid shrink-0 place-items-center rounded-full bg-gold text-ink" style={{ width: size, height: size }} aria-hidden><BellSimple weight="fill" style={{ width: size * 0.5, height: size * 0.5 }} /></span>;
}

/**
 * Scrollbar of the Bell chats (website and table QR): a thin gold bar on a clear track, inset from the rounded corners,
 * like the dashboard menu's. Chrome, Edge and Safari use the ::-webkit-scrollbar rules; Firefox the thin gold scrollbar-color.
 */
export const CHAT_SCROLL = [
  '[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-track]:my-3 [&::-webkit-scrollbar-track]:bg-transparent',
  '[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[linear-gradient(180deg,var(--color-gold-light),var(--color-gold))] [&::-webkit-scrollbar-thumb:hover]:bg-gold-light',
  'supports-[not_selector(::-webkit-scrollbar)]:[scrollbar-width:thin] supports-[not_selector(::-webkit-scrollbar)]:[scrollbar-color:var(--color-gold)_transparent]',
].join(' ');

const START = [{ from: 'bell', text: 'Hi, good to see you. What would you like to do tonight?', cards: [{ type: 'quick', options: ['Book a table', 'Order food', 'Track my order'] }] }];

function Cards({ cards, onQuick, disabled }) {
  if (!cards?.length) return null;
  return (
    <div className="ml-[42px] mt-2 space-y-2">
      {cards.map((c, i) =>
        c.type === 'quick' ? (
          <div key={i} className="flex flex-wrap gap-2">{c.options.map((o) => <button key={o} type="button" disabled={disabled} onClick={() => onQuick(o)} className="rounded-full border border-gold px-3.5 py-2 text-xs font-semibold text-cream hover:bg-gold hover:text-ink disabled:opacity-50">{o}</button>)}</div>
        ) : c.type === 'link' ? (
          <Link key={i} href={c.href} className="inline-flex items-center gap-2 rounded-[2px] bg-gold px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-ink hover:bg-gold-light">{c.label}<ArrowRight className="size-4" /></Link>
        ) : (
          <div key={i} className="flex flex-col gap-3 sm:flex-row">
            {c.tables.map((t, k) => (
              <div key={t.number} className={`w-full overflow-hidden rounded-[4px] border bg-rail sm:w-[220px] ${k === 0 ? 'border-gold' : 'border-line'}`}>
                <div className="relative h-24"><Image src={k === 0 ? '/images/pages/table-view.jpg' : '/images/pages/room.jpg'} alt="" fill sizes="220px" className="object-cover" /></div>
                <div className="space-y-1 p-3">
                  <div className="flex items-center justify-between"><p className="font-semibold text-cream">Table {t.number}</p><span className="inline-flex items-center gap-1 text-[0.6875rem] font-semibold text-gold-light"><span className="size-1.5 rounded-full bg-gold" />Free</span></div>
                  <p className="text-xs text-blush">{t.place}</p><p className="text-xs text-mute">{t.note}</p>
                  <Link href={t.href} className={`btn btn-sm mt-2 w-full ${k === 0 ? 'btn-gold' : 'btn-outline'}`}>Book table {t.number}</Link>
                </div>
              </div>
            ))}
          </div>
        ),
      )}
    </div>
  );
}

/**
 * The website chat with Bell. The server remembers the conversation (see /api/bell and lib/bell-memory.js):
 * `history` is what Bell already said in this chat, so a refresh shows it again, and Bell answers with it in mind.
 */
export function BellChat({ phone, signedIn, firstName, history = [] }) {
  const start = signedIn ? [{ ...START[0], text: `Hi ${firstName ?? 'there'}, good to see you. What would you like to do tonight?` }]
    : [{ from: 'bell', text: 'Hi, I am Bell. I can answer questions now. To book a table or order food, please sign in first.', cards: [{ type: 'link', label: 'Sign in', href: '/sign-in?next=/chat' }, { type: 'quick', options: ['What are your hours?', 'Plan an event'] }] }];
  const [msgs, setMsgs] = useState(() => [...start, ...history]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef(null);

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [msgs, busy]);

  const send = async (raw) => {
    const t = raw.trim();
    if (!t || busy) return;
    const next = [...msgs, { from: 'guest', text: t }];
    setMsgs(next); setText(''); setBusy(true);
    try {
      const r = await fetch('/api/bell', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: t }) });
      const reply = (await r.json());
      setMsgs((m) => [...m, { from: 'bell', text: reply.text ?? 'Sorry, something went wrong.', cards: reply.cards }]);
    } catch {
      setMsgs((m) => [...m, { from: 'bell', text: `I could not send that. Check your internet and try again, or call ${phone}.` }]);
    } finally { setBusy(false); }
  };

  return (
    <div className="flex h-[calc(100dvh-4.5rem)] flex-col overflow-hidden bg-base lg:h-[720px] lg:rounded-[4px] lg:border lg:border-line">
      <div className="flex items-center gap-3 bg-deep px-3 py-3 lg:px-6 lg:py-4">
        <Link href="/" aria-label="Back to home" className="grid size-11 place-items-center lg:hidden"><ArrowLeft className="size-5" /></Link>
        <BellIcon />
        <div className="flex-1"><p className="font-semibold text-cream">Bell</p><p className="flex items-center gap-1.5 text-xs text-blush"><span className="size-2 rounded-full bg-green" />Online, replies in seconds</p></div>
        <a href="https://wa.me/923005550164" target="_blank" rel="noreferrer" aria-label="Continue on WhatsApp" title="Continue on WhatsApp" className="grid size-11 place-items-center rounded-full border border-line transition-colors hover:border-[#25d366] hover:bg-[#25d366] hover:text-white"><WhatsappLogo className="size-5" /></a>
        <button type="button" onClick={async () => { setMsgs(start); setText(''); try { await fetch('/api/bell', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ reset: true }) }); } catch { /* the next message starts a chat anyway */ } }}
          disabled={busy || msgs.length <= start.length} title="Clear this chat and start a new one" aria-label="Start a new chat"
          className="group inline-flex h-11 items-center gap-2 rounded-full border border-line px-3 text-xs font-semibold uppercase tracking-[0.08em] text-cream transition-colors hover:border-gold hover:bg-gold hover:text-ink disabled:pointer-events-none disabled:opacity-40 lg:px-4">
          <ArrowCounterClockwise className="size-5 transition-transform duration-500 group-hover:-rotate-180" /><span className="hidden sm:inline">New chat</span>
        </button>
      </div>
      <div ref={list} role="log" aria-live="polite" aria-label="Chat with Bell" className={`flex-1 space-y-4 overflow-y-auto overscroll-contain border-t border-line px-4 py-5 lg:px-7 ${CHAT_SCROLL}`}>
        <p className="text-center text-xs text-mute">Today</p>
        {msgs.map((m, i) => (
          <div key={i}>
            {m.from === 'guest' ? (
              <div className="flex justify-end"><p className="max-w-[80%] rounded-[12px] bg-gold px-4 py-3 text-sm text-ink sm:max-w-[420px]">{m.text}</p></div>
            ) : (
              <div className="flex items-end gap-2.5"><BellIcon size={32} /><p className="max-w-[80%] rounded-[12px] bg-raise px-4 py-3 text-sm text-cream sm:max-w-[440px]">{m.text}</p></div>
            )}
            {m.from === 'bell' ? <Cards cards={m.cards} onQuick={send} disabled={busy || i < msgs.length - 1} /> : null}
          </div>
        ))}
        {busy ? <div className="flex items-end gap-2.5"><BellIcon size={32} /><span className="flex gap-1.5 rounded-[12px] bg-raise px-4 py-4" aria-label="Bell is typing">{[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-pulse rounded-full bg-mute" style={{ animationDelay: `${d * 150}ms` }} />)}</span></div> : null}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-center gap-2.5 bg-deep px-3 py-3 lg:px-5 lg:py-4">
        <label className="flex flex-1 items-center gap-3 rounded-full border border-line bg-rail px-4 py-3 focus-within:border-gold">
          <span className="sr-only">Message to Bell</span>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} placeholder="Type a message to Bell" className="w-full bg-transparent text-sm text-cream outline-none placeholder:text-mute" />
          <Microphone className="size-5 text-gold" aria-hidden />
        </label>
        <button disabled={busy || !text.trim()} aria-label="Send" className="grid size-12 shrink-0 place-items-center rounded-full bg-gold text-ink transition-all duration-300 hover:scale-105 hover:bg-cream disabled:opacity-50 disabled:hover:scale-100"><PaperPlaneRight weight="fill" className="size-5" /></button>
      </form>
    </div>
  );
}
