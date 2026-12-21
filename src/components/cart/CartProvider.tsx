'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartLine, ServiceMode } from '@/types/domain';
import { lineKey, totals } from '@/lib/pricing';

type Cart = {
  lines: CartLine[];
  mode: ServiceMode;
  code: string;
  count: number;
  ready: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  setMode: (m: ServiceMode) => void;
  setCode: (c: string) => void;
  add: (l: Omit<CartLine, 'key' | 'quantity'>, quantity?: number) => void;
  setQuantity: (key: string, q: number) => void;
  quantityOf: (slug: string) => number;
  clear: () => void;
  totals: ReturnType<typeof totals>;
};

const Ctx = createContext<Cart | null>(null);
const KEY = 'ash-rasoi-cart-v1';

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [mode, setMode] = useState<ServiceMode>('delivery');
  const [code, setCode] = useState('');
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);

  // Load once in the browser. The cart lives in this browser only until the guest places the order.
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
      if (s) { setLines(s.lines ?? []); setMode(s.mode ?? 'delivery'); setCode(s.code ?? ''); }
    } catch { /* storage blocked: start empty */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ lines, mode, code })); } catch { /* ignore */ }
  }, [lines, mode, code, ready]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; }, [open]);

  const add = useCallback<Cart['add']>((l, quantity = 1) => {
    const key = lineKey(l.slug, l.options);
    setLines((cur) => {
      const found = cur.find((x) => x.key === key);
      if (found) return cur.map((x) => (x.key === key ? { ...x, quantity: Math.min(20, x.quantity + quantity) } : x));
      return [...cur, { ...l, key, quantity }];
    });
  }, []);
  const setQuantity = useCallback((key: string, q: number) => {
    setLines((cur) => (q <= 0 ? cur.filter((x) => x.key !== key) : cur.map((x) => (x.key === key ? { ...x, quantity: Math.min(20, q) } : x))));
  }, []);

  const value = useMemo<Cart>(() => ({
    lines, mode, code, open, ready, setOpen, setMode, setCode, add, setQuantity,
    count: lines.reduce((s, l) => s + l.quantity, 0),
    quantityOf: (slug) => lines.filter((l) => l.slug === slug).reduce((s, l) => s + l.quantity, 0),
    clear: () => { setLines([]); setCode(''); },
    totals: totals(lines, mode, code),
  }), [lines, mode, code, open, ready, add, setQuantity]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useCart must be used inside <CartProvider>');
  return c;
}
