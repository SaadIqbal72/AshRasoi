import { NextResponse } from 'next/server';
import { getLiveSnapshot, getMenu } from '@/website/lib/data';
import { getGuest } from '@/website/lib/auth/session';

/**
 * Bell, the chat assistant.
 * When N8N_BELL_WEBHOOK_URL is set, every message goes to the n8n agent and its answer comes back as is.
 * Without it, Bell answers with simple built-in rules, so the page works today.
 */
export async function POST(req) {
  const supabaseOn = process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase';
  let peek = {};
  try { peek = await req.clone().json(); } catch { /* answer() reports the bad request */ }
  const guestText = String([...(peek.messages ?? [])].reverse().find((m) => m.from === 'guest')?.text ?? '').slice(0, 600);
  const started = Date.now();

  // Paused from the dashboard (AI insights): Bell does not answer
  if (supabaseOn && guestText.trim()) {
    const config = await bellConfig();
    if (config?.paused) {
      const text = 'Bell is resting right now. Please call us on 042 555 0164, or write again in a little while.';
      void logTurn(peek.sessionId, guestText, text, [], null);
      return NextResponse.json({ text });
    }
  }

  const res = await answer(req);
  if (supabaseOn && res.ok && guestText.trim()) {
    try {
      const reply = (await res.clone().json());
      const t = guestText.toLowerCase();
      const runs = [{ tool: 'chat_model', title: 'Understood the request', ms: Date.now() - started }];
      let status = null;
      const tables = reply.cards?.find((c) => c.type === 'tables');
      if (tables && tables.type === 'tables') { runs.push({ tool: 'check_tables', title: 'Checked free tables', detail: `${tables.tables.length} found` }); status = 'waiting'; }
      else if (/(event|birthday|wedding|party|cater)/.test(t)) { runs.push({ tool: 'plan_event', title: 'Shared the events page' }); status = 'event'; }
      else if (/(menu|karahi|biryani|kebab|best|try|spicy)/.test(t)) runs.push({ tool: 'search_menu', title: 'Answered about the menu' });
      runs.push({ tool: 'reply', title: 'Sent the reply', detail: 'In the website chat', ms: Date.now() - started });
      void logTurn(peek.sessionId, guestText, reply.text, runs, status);
    } catch { /* saving the chat must never break the answer */ }
  }
  return res;
}

async function bellConfig() {
  try {
    const { createClient } = await import('@/global/lib/supabase/server');
    const { data } = await (await createClient()).rpc('bell_config', { p_restaurant: 'ash-rasoi' });
    return data ?? null;
  } catch { return null; }
}

/** Saves the guest's message, Bell's answer and what Bell did, for the AI insights screens of the dashboard. */
async function logTurn(sessionId, guestText, reply, runs, status) {
  const session = String(sessionId ?? '').slice(0, 64);
  if (session.length < 8) return;
  try {
    const guest = await getGuest();
    const { createClient } = await import('@/global/lib/supabase/server');
    await (await createClient()).rpc('bell_log_turn', {
      p_restaurant: 'ash-rasoi', p_branch: process.env.NEXT_PUBLIC_DEFAULT_BRANCH ?? 'gulberg', p_session: `web-${session}`, p_channel: 'website',
      p_guest_text: guestText, p_reply: reply, p_guest_name: guest?.name ?? null, p_guest_phone: guest?.phone ?? null, p_status: status, p_runs: runs,
    });
  } catch { /* not saved, the guest still got the answer */ }
}

async function answer(req) {
  let body;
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
    });
  }

  const hook = process.env.N8N_BELL_WEBHOOK_URL;
  if (hook) {
    try {
      const r = await fetch(hook, {
        method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.N8N_BELL_SECRET ? { 'x-bell-secret': process.env.N8N_BELL_SECRET } : {}) },
        body: JSON.stringify({ mode: 'website', sessionId: String(body.sessionId ?? '').slice(0, 64), message: last, history: messages, guest: guest ? { name: guest.name, phone: guest.phone, email: guest.email } : null, ...(await context()) }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = (await r.json());
      return NextResponse.json({ text: String(data.text ?? '…'), cards: Array.isArray(data.cards) ? data.cards : undefined });
    } catch {
      return NextResponse.json({ text: 'I could not reach the kitchen system just now. Please try again in a minute, or call 042 555 0164.' });
    }
  }
  return NextResponse.json(await builtIn(last));
}

/** What Bell needs to know right now: free tables and the menu. If one fails, Bell still answers without it. */
async function context() {
  const [live, menu] = await Promise.all([getLiveSnapshot().catch(() => null), getMenu().catch(() => null)]);
  const floor = (id) => live?.floors.find((f) => f.id === id)?.name ?? '';
  return {
    now: new Date().toLocaleString('en-US', { timeZone: 'Asia/Karachi', weekday: 'long', hour: 'numeric', minute: '2-digit' }),
    tables: live ? live.tables.filter((x) => x.status === 'free' || x.status === 'soon').map((x) => ({ number: x.number, seats: x.seats, place: `${floor(x.floorId)}, ${x.area.toLowerCase()}`, status: x.status, freeInMinutes: x.freeInMinutes ?? null })) : [],
    menu: menu ? menu.items.map((i) => ({ slug: i.slug, name: i.name, price: i.price, short: i.description, available: i.isAvailable, minutes: i.minutes, tags: i.tags ?? [], popular: (i.categoryIds ?? []).includes('loved') })) : [],
  };
}

async function builtIn(raw) {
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
    const floor = (id) => live.floors.find((f) => f.id === id)?.name ?? '';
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
