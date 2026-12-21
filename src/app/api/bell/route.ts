import { NextResponse } from 'next/server';
import { getLiveSnapshot } from '@/lib/data';
import { getGuest } from '@/lib/auth/session';
import type { BellMessage, BellReply } from '@/lib/bell';

/**
 * Bell, the chat assistant.
 * When N8N_BELL_WEBHOOK_URL is set, every message goes to the n8n agent and its answer comes back as is.
 * Without it, Bell answers with simple built-in rules, so the page works today.
 */
export async function POST(req: Request) {
  let body: { messages?: BellMessage[]; sessionId?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const messages = (body.messages ?? []).slice(-20).map((m) => ({ from: m.from === 'guest' ? 'guest' : 'bell', text: String(m.text ?? '').slice(0, 600) }));
  const last = [...messages].reverse().find((m) => m.from === 'guest')?.text ?? '';
  if (!last.trim()) return NextResponse.json({ error: 'Empty message' }, { status: 400 });

  // Bell books tables and takes orders only for signed-in guests
  const guest = await getGuest();
  const t = last.toLowerCase();
  const wantsBooking = /(table|book|reserve|seat|tonight)/.test(t);
  const wantsOrder = /(order|deliver|hungry|karahi|biryani|kebab|naan)/.test(t) && !/(track|where|late|rider|a\s?\d{4})/.test(t);
  if (!guest && (wantsBooking || wantsOrder)) {
    return NextResponse.json({
      text: wantsBooking ? 'I can book that for you. Please sign in first, so the table is saved under your name.' : 'I can take your order. Please sign in first, so the order and receipt are saved to your account.',
      cards: [{ type: 'link', label: 'Sign in', href: '/sign-in?next=/chat' }, { type: 'quick', options: ['What are your hours?', 'Plan an event'] }],
    } satisfies BellReply);
  }

  const hook = process.env.N8N_BELL_WEBHOOK_URL;
  if (hook) {
    try {
      const r = await fetch(hook, {
        method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.N8N_BELL_SECRET ? { 'x-bell-secret': process.env.N8N_BELL_SECRET } : {}) },
        body: JSON.stringify({ sessionId: String(body.sessionId ?? '').slice(0, 64), message: last, history: messages, guest: guest ? { name: guest.name, phone: guest.phone, email: guest.email } : null }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = (await r.json()) as Partial<BellReply>;
      return NextResponse.json({ text: String(data.text ?? '…'), cards: Array.isArray(data.cards) ? data.cards : undefined } satisfies BellReply);
    } catch {
      return NextResponse.json({ text: 'I could not reach the kitchen system just now. Please try again in a minute, or call 042 555 0164.' } satisfies BellReply);
    }
  }
  return NextResponse.json(await builtIn(last));
}

async function builtIn(raw: string): Promise<BellReply> {
  const t = raw.toLowerCase();
  if (/(table|book|reserve|seat|sit|tonight)/.test(t)) {
    const guests = Number(t.match(/(\d{1,2})\s*(people|guests|persons|of us)?/)?.[1] ?? 4) || 4;
    const time = t.match(/(\d{1,2})(:\d{2})?\s*(pm|am)?/)?.[0];
    const timeText = time && /\d{1,2}:\d{2}/.test(time) ? `${time.replace(/\s*(pm|am)?$/, '')} PM` : '8:30 PM';
    const live = await getLiveSnapshot();
    const quiet = /quiet|calm|mother|family|kids/.test(t);
    const fit = live.tables.filter((x) => x.status === 'free' && x.seats >= guests)
      .sort((a, b) => (quiet ? Number(/booth|private|lounge/i.test(b.area)) - Number(/booth|private|lounge/i.test(a.area)) : 0) || a.seats - b.seats).slice(0, 2);
    if (!fit.length) return { text: `There is no free table for ${guests} right now. I can put you on the waiting list.`, cards: [{ type: 'link', label: 'Join the waiting list', href: '/live-tables/full?time=9%3A30%20PM' }] };
    const floor = (id: string) => live.floors.find((f) => f.id === id)?.name ?? '';
    return {
      text: `I found ${fit.length === 1 ? 'one table' : 'two tables'} for ${guests} at ${timeText}.${quiet ? ' Both are away from the kitchen.' : ''}`,
      cards: [{ type: 'tables', tables: fit.map((x) => ({ number: x.number, seats: x.seats, place: `${floor(x.floorId)}, ${x.area.toLowerCase()}`, note: `${x.seats} seats`, href: `/live-tables/book?table=${x.number}&guests=${Math.min(guests, x.seats)}&time=${encodeURIComponent(/^(8:00|8:30|9:00|9:30|10:00|10:30) PM$/.test(timeText) ? timeText : '8:30 PM')}` })) }],
    };
  }
  if (/(track|where|late|rider|a\s?\d{4})/.test(t)) return { text: 'Add your order number and phone on the tracking page and you see the rider live.', cards: [{ type: 'link', label: 'Track my order', href: '/track' }] };
  if (/(order|food|menu|hungry|karahi|biryani|kebab|deliver)/.test(t)) return { text: 'Happy to. The karahi and seekh kebab are tonight’s favourites. You can order for delivery, pickup or your table.', cards: [{ type: 'link', label: 'Open the menu', href: '/menu' }] };
  if (/(event|birthday|wedding|party|cater|office)/.test(t)) return { text: 'We host from 12 to 180 guests, or we come to you. Tell the events team the date and number of guests.', cards: [{ type: 'link', label: 'Plan an event', href: '/events#plan' }] };
  if (/(hour|open|close|time)/.test(t)) return { text: 'We are open every day from 1:00 PM to 1:00 AM, and until 2:00 AM on Friday and Saturday.' };
  if (/(salam|hello|hi|hey|aoa)/.test(t)) return { text: 'Wa alaikum salam. What would you like to do?', cards: [{ type: 'quick', options: ['Book a table', 'Order food', 'Track my order'] }] };
  return { text: 'I can book a table, take a food order, track an order or help plan an event. What would you like?', cards: [{ type: 'quick', options: ['Book a table', 'Order food', 'Track my order', 'Plan an event'] }] };
}
