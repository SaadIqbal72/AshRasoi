import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import * as T from '@/global/lib/table-data';
import { tableBell } from '@/qr-ordering/lib/bell';

/**
 * Bell at the table. Needs the visit key from the QR scan, so only people at the table can use it.
 * With N8N_BELL_WEBHOOK_URL set, the n8n agent answers (mode "table"); the built-in rules are the backup.
 */
export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const key = String(body.guestKey ?? '');
  if (!/^[0-9a-f-]{36}$/i.test(key)) return NextResponse.json({ error: 'Scan the code on your table again.' }, { status: 401 });
  const messages = (body.messages ?? []).slice(-16).map((m) => ({ from: m.from === 'guest' ? 'guest' : 'bell', text: String(m.text ?? '').slice(0, 500) }));
  const last = [...messages].reverse().find((m) => m.from === 'guest')?.text.trim() ?? '';
  if (!last) return NextResponse.json({ error: 'Empty message' }, { status: 400 });

  let menu, visit;
  try { [menu, visit] = await Promise.all([T.getMenu(key), T.getVisit(key)]); }
  catch (e) { return NextResponse.json({ text: e instanceof T.TableError ? e.message : 'I could not reach the restaurant. Please try again.' }); }

  let reply = null;
  const hook = process.env.N8N_BELL_WEBHOOK_URL;
  if (hook) {
    try {
      const r = await fetch(hook, {
        method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.N8N_BELL_SECRET ? { 'x-bell-secret': process.env.N8N_BELL_SECRET } : {}) },
        body: JSON.stringify({
          // one chat per table visit, so the n8n memory remembers this table's conversation (the visit key itself is not sent)
          mode: 'table', sessionId: `table-${createHash('sha256').update(key).digest('hex').slice(0, 32)}`, message: last, history: messages,
          table: { number: visit.table, area: visit.area, branch: visit.branch, total: visit.total, orders: visit.orders.map((o) => ({ no: o.no, status: o.status, minutes: o.minutes, items: o.items.map((i) => `${i.quantity} x ${i.name}`) })) },
          menu: menu.items.map((i) => ({ id: i.id, name: i.name, price: i.price, available: i.available, minutes: i.minutes, popular: i.popular, tags: i.tags ?? [] })),
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (r.ok) {
        const d = (await r.json());
        if (d.text) reply = { text: String(d.text).slice(0, 1200), cards: Array.isArray(d.cards) ? d.cards.slice(0, 4) : undefined, action: d.action === 'waiter' ? 'waiter' : null };
      }
    } catch { /* fall back to the built-in rules */ }
  }
  reply ??= tableBell(last, menu, visit);

  if (reply.action === 'waiter') {
    try { await T.requestService(key, 'waiter'); visit = await T.getVisit(key); }
    catch { reply = { text: 'I could not reach your waiter. Please wave to any staff member, sorry about that.' }; }
  }
  // only real dishes from this menu, with today's price
  const cards = reply.cards?.map((c) => c.type !== 'dishes' ? c : { ...c, dishes: c.dishes.flatMap((d) => { const i = menu.items.find((x) => x.id === d.id); return i ? [{ ...d, name: i.name, price: i.price, image: i.image, short: i.short }] : []; }) });
  return NextResponse.json({ text: reply.text, cards, waiterCalled: visit.waiterCalled });
}
