import 'server-only';
/**
 * Sample mode for the AI insights screens: an evening of Bell at Ash Rasoi, Gulberg, as in Figma.
 * Lives in memory while the server runs. Same shapes as the dash_bell_* functions in Supabase.
 */
const ago = (m) => new Date(Date.now() - m * 60_000).toISOString();
const SKILLS = { book_table: true, plan_event: true, share_ratings: true, answer_menu: true, ask_rating: true, call_person: true };

const CHATS = [
  ['c-rabia', 'whatsapp', 'Rabia Anwar', '0312 555 0151', null, 'booked', 'Perfect, thank you', 0],
  ['c-ali', 'website', 'Ali Hassan', '0300 555 0122', null, 'waiting', 'Is 9:30 possible for 2?', 13],
  ['c-noor', 'website', 'Noor Fatima', '0321 555 0188', null, 'event', 'Silver, 5 in the evening', 31],
  ['c-omar', 'whatsapp', 'Omar Sheikh', '0333 555 0107', null, 'with_staff', 'My order is late again', 46],
  ['c-t7', 'qr_menu', null, null, 7, 'answered', 'Which karahi is the best?', 53],
  ['c-nadeem', 'whatsapp', 'Nadeem Akram', '0345 555 0170', null, 'booked', 'We will be 8 people', 70],
  ['c-hina', 'whatsapp', 'Hina Raza', '0301 555 0193', null, 'rated', 'The chai was great', 91],
  ['c-sara', 'whatsapp', 'Sara Javed', '0302 555 0144', null, 'answered', 'Do you have a kids menu?', 109],
];

function seed() {
  const chats = CHATS.map(([id, channel, name, phone, table, status, last, m]) => ({ id, channel, name: name ?? `Guest at table ${table}`, phone, table, status, last, lastAt: ago(m), takenOver: status === 'with_staff', takenOverByMe: false }));
  const booking = { type: 'booking', title: 'Table booked', number: 318, when: 'Today', time: '9:15 PM', guests: 3, table: 2 };
  const messages = {
    'c-rabia': [
      ['guest', 'Assalam o alaikum, table for 3 tonight around 9?', 2], ['bell', 'Wa alaikum assalam Rabia. 9:00 is full. I can do 8:45 or 9:15 for 3 people. Which one suits you?', 2],
      ['guest', '9:15 please. Is the karahi good?', 1], ['bell', 'Guests give it 4.8 out of 5. The half karahi is enough for 2 or 3 people. Your table is booked.', 1, booking], ['guest', 'Perfect, thank you', 0],
    ],
  };
  const runs = {
    'c-rabia': [['chat_model', 'Understood the request', 'Table, 3 guests, around 9 PM'], ['check_tables', 'Checked free tables', '3 times found'], ['read_ratings', 'Read meal ratings', 'Chicken karahi, 4.8'], ['book_table', 'Booked table 2', 'Saved in Reservations'], ['reply', 'Sent the confirmation', 'On WhatsApp']],
  };
  return {
    settings: { paused: false, skills: { ...SKILLS }, instructions: 'You help guests of Ash Rasoi. Be short and friendly. Always check free tables before you promise a time. Pass allergy questions to staff.', languages: 'Urdu and English', memory: 20, openingLine: 'Assalam o alaikum, I am Bell', updatedAt: ago(600) },
    chats, booking,
    messages: Object.fromEntries(chats.map((c) => [c.id, (messages[c.id] ?? [['guest', c.last, 0], ['bell', 'Happy to help. Let me check that for you.', 0]]).map(([from, text, m, card], i) => ({ id: `${c.id}-${i}`, from, text, card: card ?? null, at: new Date(new Date(c.lastAt).getTime() - m * 60_000).toISOString() }))])),
    runs: Object.fromEntries(chats.map((c) => [c.id, (runs[c.id] ?? [['chat_model', 'Understood the request', null], ['reply', 'Sent a reply', c.channel === 'whatsapp' ? 'On WhatsApp' : 'In the same chat']]).map(([tool, title, detail]) => ({ tool, title, detail, ok: true, ms: 1200 }))])),
  };
}
const store = () => (globalThis.__bellSample ??= seed());
const counts = (list) => ({ all: list.length, bookings: list.filter((c) => ['booked', 'waiting'].includes(c.status)).length, events: list.filter((c) => c.status === 'event').length, ratings: list.filter((c) => c.status === 'rated').length, staff: list.filter((c) => c.status === 'with_staff').length });

export function sampleOverview() {
  const s = store();
  return {
    settings: { paused: s.settings.paused, skills: s.settings.skills },
    kpi: { chats: 64, whatsapp: 41, booked: 9, bookedTonight: 4, events: 2, handed: 5, replyMs: 2000, solved: 92 },
    skillCounts: { book_table: 9, plan_event: 2, share_ratings: 26, answer_menu: 31, ask_rating: 38, call_person: 5 },
    channels: { whatsapp: 41, website: 15, qr_menu: 8 },
    latest: [
      { at: ago(0), chatId: 'c-rabia', guest: 'Rabia Anwar', channel: 'whatsapp', did: 'Booked table 2 for 3 guests at 9:15 PM', result: 'booked' },
      { at: ago(5), chatId: 'c-t7', guest: 'Table 7', channel: 'qr_menu', did: 'Recommended the chicken karahi, rated 4.8', result: 'ordered' },
      { at: ago(13), chatId: 'c-ali', guest: 'Ali Hassan', channel: 'website', did: 'Asked to book table 15 for 2 at 9:30 PM', result: 'waiting' },
      { at: ago(31), chatId: 'c-noor', guest: 'Noor Fatima', channel: 'website', did: 'Sent a birthday quotation for 35 guests', result: 'event' },
      { at: ago(46), chatId: 'c-omar', guest: 'Omar Sheikh', channel: 'whatsapp', did: 'Passed a late delivery complaint to Bilal', result: 'with_staff' },
    ],
    live: { chat: s.chats[0], messages: [{ from: 'guest', text: 'Table for 3 tonight around 9?' }, { from: 'bell', text: '9:00 is full. I can do 9:15.' }, { from: 'guest', text: '9:15 please' }, { from: 'bell', text: 'Your table is booked.', card: s.booking }] },
    sample: true,
  };
}

export function sampleChats(filter = 'all', search = '') {
  const s = store(), q = search.trim().toLowerCase();
  const pick = { all: () => true, bookings: (c) => ['booked', 'waiting'].includes(c.status), events: (c) => c.status === 'event', ratings: (c) => c.status === 'rated', staff: (c) => c.status === 'with_staff' }[filter] ?? (() => true);
  const chats = s.chats.filter(pick).filter((c) => !q || [c.name, c.phone, c.last].some((x) => String(x ?? '').toLowerCase().includes(q)) || (s.messages[c.id] ?? []).some((m) => m.text.toLowerCase().includes(q)));
  return { today: 64, handling: 3, counts: { ...counts(s.chats), all: 64 }, chats, sample: true };
}

export function sampleChat(id) {
  const s = store(), chat = s.chats.find((c) => c.id === id);
  if (!chat) throw new Error('Chat not found');
  return { chat, messages: s.messages[id] ?? [], runs: s.runs[id] ?? [], guest: chat.phone ? { visits: 15, spent: 28600, lastVisit: '2026-12-12T19:30:00Z', likes: 'Seekh kebab' } : null };
}

export function sampleTakeOver(id, on) {
  const c = store().chats.find((x) => x.id === id);
  if (!c) throw new Error('Chat not found');
  c.takenOver = on; c.takenOverByMe = on; if (on) c.status = 'with_staff';
}
export function sampleReply(id, text) {
  const s = store(), c = s.chats.find((x) => x.id === id);
  if (!c?.takenOverByMe) throw new Error('Take over the chat first');
  (s.messages[id] ??= []).push({ id: `${id}-${Date.now()}`, from: 'staff', text, card: null, at: new Date().toISOString() });
  c.last = text; c.lastAt = new Date().toISOString();
}

export function sampleWorkflow() {
  const s = store();
  return {
    settings: s.settings,
    stats: { runs: 412, worked: 99, avgMs: 2000 },
    lastRun: { at: ago(1), guest: 'Rabia Anwar' },
    runs: [{ title: 'Booked table 2', ok: true, ms: 2000 }, { title: 'Read meal ratings', ok: true, ms: 1000 }, { title: 'Event request 2083', ok: true, ms: 3000 }, { title: 'Alerted Bilal', ok: true, ms: 1000 }],
    sample: true,
  };
}
export function sampleSave(p) { Object.assign(store().settings, p, { updatedAt: new Date().toISOString() }); }
export function sampleSwitch(key, on) {
  const s = store().settings;
  if (key === 'paused') s.paused = on; else s.skills[key] = on;
  return { paused: s.paused, skills: s.skills };
}

const DISHES = [
  ['d-karahi', 'Chicken karahi', 1450, '/images/menu/karahi.jpg', 4.8, 212, 'Fresh ginger, very tender', true],
  ['d-biryani', 'Chicken biryani', 480, '/images/menu/biryani.jpg', 4.7, 188, 'Good portion, rich smell', true],
  ['d-kebab', 'Seekh kebab', 780, '/images/menu/kebab.jpg', 4.6, 141, 'Juicy, some say dry at night', true],
  ['d-steak', 'Pepper steak', 1890, '/images/menu/steak.jpg', 4.6, 64, 'Great sauce', false],
  ['d-burger', 'Zinger burger', 690, '/images/menu/burger.jpg', 4.5, 133, 'Crispy, big size', true],
  ['d-wings', 'Peri peri wings', 590, '/images/menu/wings.jpg', 4.4, 97, 'Spicy, good for sharing', true],
  ['d-pizza', 'Fajita pizza', 1650, '/images/menu/pizza.jpg', 4.3, 88, 'Cheesy, a bit oily', false],
  ['d-fries', 'Masala fries', 320, '/images/menu/fries.jpg', 4.1, 120, 'Sometimes cold', false],
];
const dishes = () => (store().dishes ??= DISHES.map(([id, name, price, image, avg, count, say, suggests]) => ({ id, name, price, image, avg, count, say, suggests, available: true })));
export function sampleRatings() {
  return {
    kpi: { avg: 4.5, count: 1043, dishes: 8, today: 38, paidToday: 62, low: 2, answerRate: 61 },
    dishes: dishes(),
    comments: [{ name: 'Hina Raza', text: 'The chai was great', stars: 5, at: ago(91) }, { name: 'Guest at table 7', text: 'The kebab was a bit dry', stars: 3, at: ago(120) }, { name: 'Tariq Mehmood', text: 'Best biryani in Gulberg', stars: 5, at: ago(200) }],
    sample: true,
  };
}
export function sampleSuggest(id, on) { const d = dishes().find((x) => x.id === id); if (d) d.suggests = on; }
