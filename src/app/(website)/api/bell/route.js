import { NextResponse } from 'next/server';
import { getLiveSnapshot, getMenu } from '@/website/lib/data';
import { getGuest } from '@/website/lib/auth/session';
import { BELL_COOKIE, bellCookieOptions, bellKey, getBellSession, loadBellHistory, newBellSession, rememberSampleTurn } from '@/website/lib/bell-memory';

/**
 * Bell, the chat assistant.
 * When N8N_BELL_WEBHOOK_URL is set, every message goes to the n8n agent and its answer comes back as is.
 * Without it, Bell answers with simple built-in rules, so the page works today.
 *
 * Memory: the server owns the conversation. The chat's session id is an httpOnly cookie (lib/bell-memory.js);
 * each turn is saved with bell_log_turn, and before answering Bell reads the chat back (bell_history), up to the
 * "memory" setting of the Workflow screen. That history is what the agent gets, so it remembers after a refresh.
 * Body: { text } for a message, or { reset: true } to start a new chat.
 */
export async function POST(req) {
  const supabaseOn = process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase';
  let body;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }

  // New chat: a fresh session id; the old chat stays in the dashboard
  if (body?.reset) {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(BELL_COOKIE, newBellSession(), bellCookieOptions);
    return res;
  }

  // the message: { text }, or the last guest line of the older { messages } shape
  const guestText = String(body?.text ?? [...(body?.messages ?? [])].reverse().find((m) => m.from === 'guest')?.text ?? '').slice(0, 600);
  if (!guestText.trim()) return NextResponse.json({ error: 'Empty message' }, { status: 400 });

  let sid = await getBellSession();
  const fresh = !sid;
  if (fresh) sid = newBellSession();
  const withCookie = (res) => { if (fresh) res.cookies.set(BELL_COOKIE, sid, bellCookieOptions); return res; };
  const started = Date.now();

  const config = supabaseOn ? await bellConfig() : null;
  // Paused from the dashboard (AI insights): Bell does not answer
  if (config?.paused) {
    const text = 'Bell is resting right now. Please call us on 042 555 0164, or write again in a little while.';
    await logTurn(sid, guestText, text, [], null);
    return withCookie(NextResponse.json({ text }));
  }

  // what Bell remembers of this chat, then the new message
  const history = fresh ? [] : await loadBellHistory(sid, config?.memory ?? 20);
  const messages = [...history, { from: 'guest', text: guestText }];
  const reply = await answer(sid, guestText, messages);

  const t = guestText.toLowerCase();
  const runs = [{ tool: 'chat_model', title: 'Understood the request', ms: Date.now() - started }];
  let status = null;
  const tables = reply.cards?.find((c) => c.type === 'tables');
  if (tables) { runs.push({ tool: 'check_tables', title: 'Checked free tables', detail: `${tables.tables.length} found` }); status = 'waiting'; }
  else if (/(event|birthday|wedding|party|cater)/.test(t)) { runs.push({ tool: 'plan_event', title: 'Shared the events page' }); status = 'event'; }
  else if (/(menu|karahi|biryani|kebab|best|try|spicy)/.test(t)) runs.push({ tool: 'search_menu', title: 'Answered about the menu' });
  runs.push({ tool: 'reply', title: 'Sent the reply', detail: 'In the website chat', ms: Date.now() - started });
  // saved before answering, so the next message (or a refresh) already sees this turn
  await logTurn(sid, guestText, reply.text, runs, status, reply.cards);
  return withCookie(NextResponse.json(reply));
}

async function bellConfig() {
  try {
    const { createClient } = await import('@/global/lib/supabase/server');
    const { data } = await (await createClient()).rpc('bell_config', { p_restaurant: 'ash-rasoi' });
    return data ?? null;
  } catch { return null; }
}

/** Saves the guest's message, Bell's answer and what Bell did: Bell's memory, and the AI insights screens of the dashboard. */
async function logTurn(sid, guestText, reply, runs, status, cards) {
  if (process.env.NEXT_PUBLIC_DATA_SOURCE !== 'supabase') { rememberSampleTurn(sid, guestText, reply, cards); return; }
  try {
    const guest = await getGuest();
    const { createClient } = await import('@/global/lib/supabase/server');
    const { error } = await (await createClient()).rpc('bell_log_turn', {
      p_restaurant: 'ash-rasoi', p_branch: process.env.NEXT_PUBLIC_DEFAULT_BRANCH ?? 'gulberg', p_session: bellKey(sid), p_channel: 'website',
      p_guest_text: guestText, p_reply: reply, p_guest_name: guest?.name ?? null, p_guest_phone: guest?.phone ?? null, p_status: status, p_runs: runs,
      p_card: Array.isArray(cards) && cards.length ? { type: 'replies', cards } : null, // only a 'booking' card shows as a card in the dashboard
    });
    if (error) console.error('[bell log]', error.message);
  } catch (e) { console.error('[bell log]', e?.message ?? e); /* not saved, the guest still got the answer */ }
}

/** Bell's answer to the last message. `messages` is the remembered chat plus the new message, oldest first. */
async function answer(sid, last, messages) {
  // Bell books tables and takes orders only for signed-in guests
  const guest = await getGuest();
  const t = last.toLowerCase();
  const wantsBooking = /(table|book|reserve|seat|tonight)/.test(t);
  const wantsOrder = /(order|deliver|hungry|karahi|biryani|kebab|naan)/.test(t) && !/(track|where|late|rider|a\s?\d{4})/.test(t);
  if (!guest && (wantsBooking || wantsOrder)) {
    return {
      text: wantsBooking ? 'I can book that for you. Please sign in first, so the table is saved under your name.' : 'I can take your order. Please sign in first, so the order and receipt are saved to your account.',
      cards: [{ type: 'link', label: 'Sign in', href: '/sign-in?next=/chat' }, { type: 'quick', options: ['What are your hours?', 'Plan an event'] }],
    };
  }

  const hook = process.env.N8N_BELL_WEBHOOK_URL;
  if (hook) {
    try {
      // sessionId is the same on every message of this chat, so an n8n memory node keyed on it remembers too
      const r = await fetch(hook, {
        method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.N8N_BELL_SECRET ? { 'x-bell-secret': process.env.N8N_BELL_SECRET } : {}) },
        body: JSON.stringify({ mode: 'website', sessionId: bellKey(sid), message: last, history: messages, guest: guest ? { name: guest.name, phone: guest.phone, email: guest.email } : null, ...(await context()) }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) throw new Error(String(r.status));
      const data = (await r.json());
      return { text: String(data.text ?? '…'), cards: Array.isArray(data.cards) ? data.cards : undefined };
    } catch {
      return { text: 'I could not reach the kitchen system just now. Please try again in a minute, or call 042 555 0164.' };
    }
  }
  return builtIn(last, messages);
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

async function builtIn(raw, messages = []) {
  // memory: the guest's earlier lines. "Book a table" then "4 people at 9:00" is read as one booking.
  const before = messages.slice(0, -1).filter((m) => m.from === 'guest').slice(-3).map((m) => m.text.toLowerCase());
  const booking = /(table|book|reserve|seat|sit|tonight)/;
  const followUp = !booking.test(raw.toLowerCase()) && /\d/.test(raw) && before.some((x) => booking.test(x));
  const t = followUp ? [...before, raw.toLowerCase()].join(' ') : raw.toLowerCase();
  const back = messages.length > 1;
  if (booking.test(t)) {
    // a time is "9:00", "9:30 pm" or "9 pm"; the guests are "4 people", or else a bare number that is not the time
    const timeRe = /\b(\d{1,2}):(\d{2})\s*(pm|am)?|\b(\d{1,2})\s*(pm|am)\b/;
    const time = t.match(timeRe);
    const guests = Number(t.match(/(\d{1,2})\s*(people|guests|persons|of us)/)?.[1] ?? t.replace(new RegExp(timeRe, 'g'), ' ').match(/\b(\d{1,2})\b/)?.[1] ?? 4) || 4;
    const timeText = time ? `${time[1] ?? time[4]}:${time[2] ?? '00'} PM` : '8:30 PM';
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
  if (/(salam|hello|hi|hey|aoa)/.test(t)) return { text: back ? 'Wa alaikum salam, good to have you back. What would you like to do?' : 'Wa alaikum salam. What would you like to do?', cards: [{ type: 'quick', options: ['Book a table', 'Order food', 'Track my order'] }] };
  return { text: 'I can book a table, take a food order, track an order or help plan an event. What would you like?', cards: [{ type: 'quick', options: ['Book a table', 'Order food', 'Track my order', 'Plan an event'] }] };
}
