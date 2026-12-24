'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, PaperPlaneRight, Plus } from '@/global/components/icons';
import { BellIcon, CHAT_SCROLL } from '@/global/components/BellChat';
import { DishSheet } from '@/qr-ordering/components/DishSheet';
import { TableHeader, TableNav } from '@/qr-ordering/components/TableShell';
import { useTable } from '@/qr-ordering/components/TableProvider';
import { rupees } from '@/global/lib/format';

export default function TableBell() {
  const { visit, guestKey, base, item, add, refresh, cartCount, cartTotal } = useTable();
  const first = { from: 'bell', text: `Hi, I am Bell. I can help you choose, add food to your order, check on your food or call your waiter at table ${visit.table}.`, cards: [{ type: 'quick', options: ['What do you recommend?', 'Order for 4 people', 'Something not spicy', 'How long is my food?'] }] };
  const store = `ash-bell:${guestKey}`;
  const [msgs, setMsgs] = useState([first]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(null);
  const [added, setAdded] = useState({});
  const list = useRef(null);

  const [ready, setReady] = useState(false); // true once the saved chat has been read

  // The chat is kept on this phone for this visit (localStorage), so a refresh, closing the tab
  // or moving between screens carries on the same chat. It is read first and only then saved,
  // so the greeting can never overwrite a saved chat.
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(store) ?? sessionStorage.getItem(store) ?? 'null');
      const kept = Array.isArray(s) ? s : s?.msgs;
      if (Array.isArray(kept) && kept.length > 1) setMsgs(kept);
    } catch { /* ignore */ }
    setReady(true);
  }, [store]);
  useEffect(() => {
    if (!ready) return;
    try { if (msgs.length > 1) localStorage.setItem(store, JSON.stringify({ msgs: msgs.slice(-40), at: Date.now() })); } catch { /* private mode: the chat is just not kept */ }
  }, [msgs, store, ready]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [msgs, busy]);

  const send = async (raw) => {
    const t = raw.trim();
    if (!t || busy) return;
    const next = [...msgs, { from: 'guest', text: t }];
    setMsgs(next); setText(''); setBusy(true);
    try {
      const r = await fetch('/api/table/bell', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ guestKey, messages: next.map(({ from, text }) => ({ from, text })) }) });
      const d = (await r.json());
      setMsgs((m) => [...m, { from: 'bell', text: d.text ?? d.error ?? 'Sorry, something went wrong.', cards: d.cards }]);
      if (d.waiterCalled) void refresh();
    } catch {
      setMsgs((m) => [...m, { from: 'bell', text: 'I could not send that. Check your internet, or wave to your waiter.' }]);
    } finally { setBusy(false); }
  };

  const addDish = (d, k) => {
    const it = item(d.id);
    if (!it) return;
    if (d.choose) { setSheet({ item: it, qty: d.quantity, k }); return; }
    add(it.id, it.groups.filter((g) => g.required).map((g) => g.options[0]?.id).filter(Boolean), d.quantity);
    setAdded((a) => ({ ...a, [k]: true }));
  };

  return (
    <div className="flex h-dvh flex-col bg-base">
      <TableHeader title="Ask Bell" />
      <h1 className="sr-only">Ask Bell</h1>
      <div ref={list} role="log" aria-live="polite" aria-label="Chat with Bell" className={`mx-auto w-full max-w-xl flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-44 pt-5 ${CHAT_SCROLL}`}>
        {msgs.map((m, i) => (
          <div key={i}>
            {m.from === 'guest' ? (
              <div className="flex justify-end"><p className="max-w-[80%] rounded-[12px] bg-gold px-4 py-3 text-sm text-ink">{m.text}</p></div>
            ) : (
              <div className="flex items-end gap-2.5"><BellIcon size={32} /><p className="max-w-[82%] rounded-[12px] bg-raise px-4 py-3 text-sm text-cream">{m.text}</p></div>
            )}
            {m.cards?.map((c, ci) => (
              <div key={ci} className="ml-[42px] mt-2">
                {c.type === 'quick' ? (
                  <div className="flex flex-wrap gap-2">{c.options.map((o) => <button key={o} type="button" disabled={busy || i < msgs.length - 1} onClick={() => send(o)} className="rounded-full border border-gold px-3.5 py-2 text-xs font-semibold hover:bg-gold hover:text-ink disabled:opacity-40">{o}</button>)}</div>
                ) : c.type === 'link' ? (
                  <Link href={`${base}/${c.href.replace(/^\/+/, '')}`} className="inline-flex items-center gap-2 rounded-[2px] bg-gold px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-ink hover:bg-gold-light">{c.label}<ArrowRight className="size-4" /></Link>
                ) : (
                  <ul className="space-y-2">
                    {c.dishes.map((d) => {
                      const k = `${i}.${ci}.${d.id}`;
                      return (
                        <li key={d.id} className="flex items-center gap-3 rounded-[4px] border border-line bg-rail p-2.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={d.image ?? '/images/menu/karahi.jpg'} alt="" className="size-14 shrink-0 rounded-[4px] object-cover" />
                          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{d.quantity > 1 ? `${d.quantity} × ` : ''}{d.name}</span><span className="block truncate text-xs text-blush">{d.short}</span><span className="text-xs font-semibold text-gold-light">{rupees(d.price * d.quantity)}</span></span>
                          {visit.status !== 'closed' ? (
                            <button type="button" onClick={() => addDish(d, k)} disabled={added[k]} className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold ${added[k] ? 'bg-green/20 text-cream' : 'bg-gold text-ink hover:bg-gold-light'}`}>
                              {added[k] ? <><Check weight="bold" className="size-3.5" />Added</> : d.choose ? 'Choose' : <><Plus weight="bold" className="size-3.5" />Add</>}
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            ))}
          </div>
        ))}
        {busy ? <div className="flex items-end gap-2.5"><BellIcon size={32} /><span className="flex gap-1.5 rounded-[12px] bg-raise px-4 py-4" aria-label="Bell is typing">{[0, 1, 2].map((d) => <span key={d} className="size-1.5 animate-pulse rounded-full bg-mute" style={{ animationDelay: `${d * 150}ms` }} />)}</span></div> : null}
      </div>
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-deep">
        {cartCount > 0 ? <Link href={`${base}/cart`} className="mx-auto flex max-w-xl items-center justify-between bg-gold px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-ink hover:bg-gold-light"><span>{cartCount} in your order, review and send</span><span>{rupees(cartTotal)}</span></Link> : null}
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="mx-auto flex max-w-xl items-center gap-2.5 px-4 py-3">
          <label className="flex flex-1 items-center rounded-full border border-line bg-rail px-4 py-3 focus-within:border-gold">
            <span className="sr-only">Message to Bell</span>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Ask Bell, or say “2 seekh kebab”" className="w-full bg-transparent text-sm outline-none placeholder:text-mute" />
          </label>
          <button disabled={busy || !text.trim()} aria-label="Send" className="grid size-12 shrink-0 place-items-center rounded-full bg-gold text-ink disabled:opacity-50"><PaperPlaneRight weight="fill" className="size-5" /></button>
        </form>
      </div>
      <TableNav hideCart />
      {sheet ? <DishSheet item={sheet.item} quantity={sheet.qty} onClose={() => setSheet(null)} onAdded={() => setAdded((a) => ({ ...a, [sheet.k]: true }))} /> : null}
    </div>
  );
}
