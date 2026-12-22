'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { placeTableOrderAction, rateAction, serviceAction, startVisitAction, visitAction } from '@/app/actions/table';
import type { Result, TCartLine, TItem, TMenu, TVisit } from '@/lib/table/types';
import { ScanScreen } from './ScanScreen';

type Ctx = {
  token: string; base: string; guestKey: string; menu: TMenu; visit: TVisit; cart: TCartLine[]; note: string;
  cartCount: number; cartTotal: number;
  item: (id: string) => TItem | undefined;
  linePrice: (l: TCartLine) => number; optionNames: (l: TCartLine) => string;
  add: (itemId: string, optionIds: string[], quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void; setNote: (n: string) => void;
  sendOrder: () => Promise<string | null>; callWaiter: () => Promise<string | null>; askBill: () => Promise<string | null>;
  rate: (r: { orderItemId: string; stars: number }[], comment: string) => Promise<string | null>;
  refresh: () => Promise<void>;
};
const C = createContext<Ctx | null>(null);
export function useTable() {
  const v = useContext(C);
  if (!v) throw new Error('useTable needs TableProvider');
  return v;
}

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (Number(c) ^ (Math.random() * 16) >> (Number(c) / 4)).toString(16)));
type Saved = { cart: TCartLine[]; note: string; requestId: string };
const read = (k: string): Saved | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };
const write = (k: string, v: Saved) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: the cart is just not kept */ } };

/**
 * Opens the table after the QR scan and keeps menu, cart and live order status for every table screen.
 * Everyone who scans the same table shares one visit, so the waiter sees one table, not five phones.
 */
export function TableProvider({ token, children }: { token: string; children: React.ReactNode }) {
  const [loaded, setLoaded] = useState<{ guestKey: string; menu: TMenu } | null>(null);
  const [visit, setVisit] = useState<TVisit | null>(null);
  const [error, setError] = useState<{ title: string; text: string; again: boolean } | null>(null);
  const [cart, setCart] = useState<TCartLine[]>([]);
  const [note, setNote] = useState('');
  // the same id is sent again after a failed try, so one order is never made twice
  const requestId = useRef('');
  const key = loaded?.guestKey;

  const start = useCallback(async () => {
    setError(null);
    let kept: string | null = null;
    try { kept = sessionStorage.getItem(`ash-visit:${token}`); } catch { /* ignore */ }
    const r = await startVisitAction(token, kept);
    if (!r.ok) {
      setError({ title: r.code === 'TABLE_NOT_FOUND' ? 'We do not know this code' : 'We could not open your table', text: r.code === 'TABLE_NOT_FOUND' ? 'This QR code is not linked to a table. Please ask a waiter, they will take your order.' : r.error, again: r.code === 'OFFLINE' });
      return;
    }
    const { guestKey, menu, visit: v } = r.data;
    try { sessionStorage.setItem(`ash-visit:${token}`, guestKey); } catch { /* ignore */ }
    const saved = read(`ash-cart:${guestKey}`);
    const known = new Set(menu.items.filter((i) => i.available).map((i) => i.id));
    setCart(saved?.cart.filter((l) => known.has(l.itemId)) ?? []);
    setNote(saved?.note ?? '');
    requestId.current = saved?.requestId || newId();
    setVisit(v);
    setLoaded({ guestKey, menu });
  }, [token]);
  useEffect(() => { void start(); }, [start]);
  useEffect(() => { if (key) write(`ash-cart:${key}`, { cart, note, requestId: requestId.current }); }, [key, cart, note]);

  const refresh = useCallback(async () => {
    if (!key) return;
    const r = await visitAction(key);
    if (r.ok) setVisit(r.data);
  }, [key]);
  // live status: ask again every 5 seconds while the screen is on
  useEffect(() => {
    if (!key) return;
    const tick = () => { if (!document.hidden) void refresh(); };
    const t = setInterval(tick, 5000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); };
  }, [key, refresh]);

  const value = useMemo<Ctx | null>(() => {
    if (!loaded || !visit) return null;
    const item = (id: string) => loaded.menu.items.find((i) => i.id === id);
    const chosen = (l: TCartLine) => item(l.itemId)?.groups.flatMap((g) => g.options.filter((o) => l.optionIds.includes(o.id))) ?? [];
    const linePrice = (l: TCartLine) => ((item(l.itemId)?.price ?? 0) + chosen(l).reduce((s, o) => s + o.priceChange, 0)) * l.quantity;
    const apply = (r: Result<TVisit>) => { if (r.ok) { setVisit(r.data); return null; } return r.error; };
    return {
      token, base: `/t/${token}`, guestKey: loaded.guestKey, menu: loaded.menu, visit, cart, note, item, linePrice, setNote, refresh,
      optionNames: (l) => chosen(l).map((o) => o.name.split(',')[0]).join(', '),
      cartCount: cart.reduce((s, l) => s + l.quantity, 0),
      cartTotal: cart.reduce((s, l) => s + linePrice(l), 0),
      add: (itemId, optionIds, quantity) => setCart((lines) => {
        const k = [itemId, ...[...optionIds].sort()].join('|');
        return lines.some((l) => l.key === k)
          ? lines.map((l) => (l.key === k ? { ...l, quantity: Math.min(20, l.quantity + quantity) } : l))
          : [...lines, { key: k, itemId, optionIds, quantity: Math.min(20, quantity) }];
      }),
      setQuantity: (k, q) => setCart((lines) => (q < 1 ? lines.filter((l) => l.key !== k) : lines.map((l) => (l.key === k ? { ...l, quantity: Math.min(20, q) } : l)))),
      sendOrder: async () => {
        const r = await placeTableOrderAction(loaded.guestKey, requestId.current, cart, note.trim());
        if (!r.ok) return r.error;
        requestId.current = newId(); setCart([]); setNote(''); setVisit(r.data);
        return null;
      },
      callWaiter: async () => apply(await serviceAction(loaded.guestKey, 'waiter')),
      askBill: async () => apply(await serviceAction(loaded.guestKey, 'bill')),
      rate: async (ratings, comment) => apply(await rateAction(loaded.guestKey, ratings, comment)),
    };
  }, [loaded, visit, cart, note, token, refresh]);

  if (error) return <ScanScreen title={error.title} text={error.text} onRetry={error.again ? start : undefined} />;
  if (!value) return <ScanScreen title="Opening your table" text="One moment, we are setting your table." loading />;
  return <C.Provider value={value}>{children}</C.Provider>;
}
