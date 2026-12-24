import 'server-only';
/**
 * Reads the website data from Supabase. Used when NEXT_PUBLIC_DATA_SOURCE=supabase.
 * Everything goes through the security definer functions in supabase/migrations/*_website.sql.
 */
import { createClient } from '@/global/lib/supabase/server';
import * as S from '@/global/lib/data/static';

const RESTAURANT = 'ash-rasoi';
const FLOOR_IDS = ['ground', 'first', 'second'];
const formatTime = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }) : undefined);

export async function fetchLiveSnapshot(branchSlug) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_live_tables', { p_restaurant: RESTAURANT, p_branch: branchSlug });
  if (error) throw error;
  const tables = (data ?? []).map((r) => ({
    number: r.table_no, seats: r.seats, area: r.area, floorId: FLOOR_IDS[r.floor_level ?? 0] ?? 'ground',
    status: r.status, freeInMinutes: r.free_in_minutes ?? undefined, reservedFor: formatTime(r.reserved_for),
  }));
  const floors = FLOOR_IDS.map((id, level) => {
    const own = tables.filter((t) => t.floorId === id);
    const base = S.floors[level];
    return { ...base, tableCount: own.length, seatCount: own.reduce((a, t) => a + t.seats, 0) };
  }).filter((f) => f.tableCount > 0);
  const busy = tables.filter((t) => t.status === 'seated' || t.status === 'soon');
  const soon = tables.filter((t) => t.status === 'soon').map((t) => t.freeInMinutes ?? 30);
  return {
    branchId: branchSlug, tables, floors,
    guestsInside: busy.reduce((a, t) => a + Math.round(t.seats * 0.8), 0),
    tablesFree: tables.filter((t) => t.status === 'free').length,
    nextTableInMinutes: soon.length ? Math.min(...soon) : 0,
    updatedAt: new Date().toISOString(),
  };
}

/** Same order as the design: karahi, biryani in the middle, kebab. */
const sigOrder = (n) => { const i = ['karahi', 'biryani', 'kebab'].findIndex((k) => n.toLowerCase().includes(k)); return i < 0 ? 9 : i; };

export async function fetchHomeData(branchSlug) {
  const supabase = await createClient();
  const [{ data, error }, live] = await Promise.all([
    supabase.rpc('get_home_content', { p_restaurant: RESTAURANT }),
    fetchLiveSnapshot(branchSlug),
  ]);
  if (error) throw error;
  const h = data;
  const toDish = (d) => ({
    id: d.id, name: d.name, description: d.description, price: Number(d.price), image: d.tall_image_url ?? webImage(d.image_url),
    tags: [...(d.is_spicy ? ['spicy'] : []), ...(d.is_vegetarian ? ['vegetarian'] : [])], isAvailable: d.is_available, isSignature: !!d.is_signature,
  });
  const branches = h.branches.map((b) => ({
    id: b.slug, slug: b.slug, name: b.name, address: b.address, hours: b.hours, phone: b.phone, image: b.image_url, isOpen: b.is_open,
    liveNote: b.slug === branchSlug ? `${live.tablesFree} tables free now` : b.is_open ? 'Open now' : 'Opens at 1:00 PM',
  }));
  return {
    site: S.site,
    slides: h.slides.map((s) => ({
      id: s.id, tab: s.tab, eyebrow: s.eyebrow, title: s.title, titleItalic: s.title_italic, text: s.body,
      primary: { label: s.primary_label, href: s.primary_href },
      secondary: { label: s.secondary_label ?? '', href: s.secondary_href ?? '#', live: s.secondary_live },
      image: s.image_url, imageMobile: s.image_mobile_url,
    })),
    live,
    // the signature plates first, then other dishes with a photo, so the home slider has enough to show
    signature: [
      ...h.dishes.filter((d) => d.is_signature).sort((a, b) => sigOrder(a.name) - sigOrder(b.name)),
      ...h.dishes.filter((d) => !d.is_signature && d.is_available && (d.tall_image_url || d.image_url)),
    ].slice(0, 8).map(toDish),
    // the short menu on the home page: two groups, four dishes each
    menu: [
      { id: 'charcoal', title: 'From the charcoal', dishes: h.dishes.filter((d) => ['Charcoal', 'Grill'].includes(d.category) && d.is_available).slice(0, 4).map(toDish) },
      { id: 'pot', title: 'From the pot', dishes: h.dishes.filter((d) => ['Karahi', 'Rice', 'Bread'].includes(d.category) && d.is_available).slice(0, 4).map(toDish) },
    ],
    events: h.events.map((e) => ({ id: e.id, title: e.title, text: e.body, image: e.image_url })),
    review: h.review ? { ...h.review, isSample: false } : S.review,
    // every published review when the database sends them; else the featured one; else the samples
    reviews: h.reviews?.length ? h.reviews.map((r) => ({ ...r, isSample: false }))
      : h.review ? [{ ...h.review, isSample: false }] : S.reviews,
    gallery: S.gallery,
    branches,
  };
}

// ======================================================================
// Menu, orders, bookings, messages and accounts
// ======================================================================
import { addMinutes } from '@/website/lib/time';

/** The ordering app keeps dish photos in /dishes, the website keeps the same photos in /images/menu. */
export const webImage = (u) => (u ? u.replace(/^\/dishes\//, '/images/menu/') : undefined);
const clock = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });

export async function fetchMenu() {
  // the menu is the same for everyone, so no sign-in cookies are needed (this also works during the build)
  const supabase = (await import('@/global/lib/supabase/public')).createPublicClient();
  const { data, error } = await supabase.rpc('get_menu_web', { p_restaurant: RESTAURANT });
  if (error) throw error;
  const m = data;
  const items = m.items.map((r) => {
    const size = r.groups.find((g) => g.required);
    const extras = r.groups.filter((g) => !g.required).flatMap((g) => g.options ?? []);
    return {
      id: r.slug, slug: r.slug, name: r.name, description: r.short, longDescription: r.description || undefined, price: Number(r.price),
      image: webImage(r.image_url), largeImage: r.large_image_url ?? undefined,
      tags: [...(r.is_spicy ? ['spicy'] : []), ...(r.is_vegetarian ? ['vegetarian'] : [])],
      isAvailable: r.is_available, backAt: r.back_at ?? undefined, minutes: r.minutes,
      categoryIds: [...(r.is_popular ? ['loved'] : []), r.category_id],
      sizes: size?.options?.map((o) => ({ id: o.id, label: o.name, price: Number(r.price) + Number(o.price) })),
      extras: extras.length ? extras.map((o) => ({ id: o.id, label: o.name, price: Number(o.price) })) : undefined,
    };
  });
  // "Good with a full table": popular bread, drinks and sides
  const sideCats = new Set(m.categories.filter((c) => ['Bread', 'Drinks', 'Sides'].includes(c.name)).map((c) => c.id));
  const pairs = items.filter((i) => i.isAvailable && i.categoryIds.some((c) => sideCats.has(c))).slice(0, 3).map((i) => i.slug);
  items.forEach((i) => { if (!sideCats.has(i.categoryIds.at(-1))) i.pairsWith = pairs; });
  return { categories: [{ id: 'loved', label: 'Most loved' }, ...m.categories.map((c) => ({ id: c.id, label: c.name }))], items };
}

const STAGE = { new: 'received', accepted: 'received', cooking: 'cooking', ready: 'ready', on_the_way: 'on_the_way', delivered: 'delivered', served: 'delivered', cancelled: 'cancelled' };

function toOrder(o) {
  let stage = STAGE[o.status] ?? 'received';
  if (o.service === 'delivery' && stage === 'ready') stage = 'cooking';
  const at = (s) => { const e = o.events?.find((x) => s.includes(x.status)); return e ? clock(e.at) : undefined; };
  const eta = clock(new Date(new Date(o.placed_at).getTime() + o.estimated_minutes * 60000).toISOString());
  const timeline = [
    { stage: 'received', label: 'Order received', at: at(['new']) ?? clock(o.placed_at) },
    { stage: 'cooking', label: 'On the fire', at: at(['cooking', 'accepted']) },
    ...(o.service === 'delivery'
      ? [{ stage: 'on_the_way', label: 'On the way', at: at(['on_the_way']) }, { stage: 'delivered', label: 'At your door', at: at(['delivered', 'served']) ?? `About ${eta}` }]
      : [{ stage: 'ready', label: o.service === 'pickup' ? 'Ready to pick up' : 'Served at your table', at: at(['ready', 'served']) ?? `About ${eta}` }]),
  ];
  const lines = (o.lines ?? []).map((l, k) => ({ key: `${k}`, slug: l.slug ?? '', name: l.name, image: webImage(l.image_url), options: l.options, unitPrice: Number(l.unit_price), quantity: l.quantity }));
  return {
    number: `A ${o.order_no}`, branchName: `Ash Rasoi, ${o.branch}`, service: o.service, lines, code: o.code ?? undefined,
    totals: { dishes: Number(o.dishes), discount: Number(o.discount), delivery: Number(o.delivery), tax: Number(o.tax), total: Number(o.total) },
    payment: o.payment ?? 'cod', paymentStatus: o.payment_status, table: o.table_no ?? undefined, channel: o.channel, customer: { name: o.name, phone: o.phone, email: o.email ?? undefined },
    address: o.address ?? undefined, riderNote: o.rider_note ?? undefined, placedAt: o.placed_at, stage, timeline,
    etaText: o.scheduled_for ? `Scheduled for ${clock(o.scheduled_for)}` : o.service === 'delivery' ? `At your door around ${eta}` : o.service === 'pickup' ? `Ready to pick up around ${eta}` : `On your table around ${eta}`,
    rider: o.rider_name ? { name: o.rider_name, phone: o.rider_phone ?? '' } : undefined,
  };
}

const digits = (n) => Number(n.replace(/\D/g, ''));
const last4 = (p) => p.replace(/\D/g, '').slice(-4);

/** "9:00 PM" today in Lahore, as an ISO time. Pakistan has no daylight saving. */
export function karachiTime(time, dayOffset = 0) {
  const now = new Date(Date.now() + 5 * 3600000 + dayOffset * 86400000);
  const m = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return null;
  const h = (+m[1] % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${now.toISOString().slice(0, 10)}T${String(h).padStart(2, '0')}:${m[2]}:00+05:00`;
}

export async function savePlacedOrder(i, branchSlug) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('place_web_order', {
    p_restaurant: RESTAURANT, p_branch: branchSlug, p_request_id: i.requestId ?? crypto.randomUUID(), p_service: i.service,
    p_items: i.lines.map((l) => ({ slug: l.slug, quantity: l.quantity, options: [l.sizeId, ...(l.extraIds ?? [])].filter((x) => !!x), note: l.note ?? null })),
    p_name: i.name, p_phone: i.phone, p_payment: i.payment, p_email: i.email, p_address: i.address, p_rider_note: i.riderNote,
    p_table_no: i.table, p_scheduled_for: i.when === 'later' && i.laterTime ? karachiTime(i.laterTime) ?? undefined : undefined, p_code: i.code, p_channel: i.channel ?? 'website',
  });
  if (error) throw new Error(error.message);
  const no = data.order_no;
  const order = await fetchOrder(`A ${no}`, last4(i.phone));
  if (!order) throw new Error('The order was saved but could not be read back. Please call us.');
  return order;
}

export async function fetchOrder(number, pin) {
  const n = digits(number);
  if (!n) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_web_order', { p_restaurant: RESTAURANT, p_order_no: n, p_phone_last4: pin });
  if (error) throw error;
  return data ? toOrder(data) : null;
}

function toBooking(r) {
  const start = new Date(r.starts_at), today = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10), day = new Date(start.getTime() + 5 * 3600000).toISOString().slice(0, 10);
  const time = clock(r.starts_at);
  return {
    number: String(r.booking_no), branchName: `Ash Rasoi, ${r.branch}`, table: r.table_no, floorName: r.floor ?? '', area: r.area,
    dateText: day === today ? 'Tonight' : start.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Karachi' }),
    time, guests: r.party_size, name: r.name, phone: r.phone, email: r.email ?? undefined, occasion: r.occasion ?? undefined, note: r.notes ?? undefined,
    holdUntil: addMinutes(time, r.hold_minutes), channel: r.channel,
  };
}

export async function saveReservation(i, branchSlug) {
  const startsAt = karachiTime(i.time);
  if (!startsAt) return { ok: false, reason: 'past' };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('create_reservation', {
    p_restaurant: RESTAURANT, p_branch: branchSlug, p_table_no: i.table, p_starts_at: startsAt, p_party_size: i.guests,
    p_name: i.name, p_phone: i.phone, p_email: i.email, p_occasion: i.occasion, p_notes: i.note, p_channel: i.channel === 'qr_table' ? 'website' : i.channel ?? 'website',
  });
  if (error) {
    if (error.code === '23P01') return { ok: false, reason: 'taken' };
    if (/seats/.test(error.message)) return { ok: false, reason: 'too_many', message: error.message };
    if (/time between now/.test(error.message)) return { ok: false, reason: 'past' };
    throw new Error(error.message);
  }
  const b = await fetchReservation(String(data), last4(i.phone));
  if (!b) throw new Error('The booking was saved but could not be read back. Please call us.');
  return { ok: true, booking: b };
}

export async function fetchReservation(number, pin) {
  const n = digits(number);
  if (!n) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_reservation', { p_restaurant: RESTAURANT, p_booking_no: n, p_phone_last4: pin });
  if (error) throw error;
  return data ? toBooking(data) : null;
}

export async function saveGuestMessage(m) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('send_guest_message', {
    p_restaurant: RESTAURANT, p_kind: m.kind, p_name: m.name, p_phone: m.phone, p_message: m.message, p_reference: m.orderNumber, p_branch: m.extra?.branch, p_details: m.extra ?? {},
  });
  if (error) throw new Error(error.message);
}

export async function fetchSiteContent() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_site_content', { p_restaurant: RESTAURANT });
  if (error) throw error;
  return data ?? {};
}

export async function fetchBranches() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_home_content', { p_restaurant: RESTAURANT });
  if (error) throw error;
  return data.branches.map((b) => ({ id: b.slug, slug: b.slug, name: b.name, address: b.address, hours: b.hours, phone: b.phone, image: b.image_url, isOpen: b.is_open, liveNote: b.is_open ? 'Open now' : 'Opens at 1:00 PM' }));
}

export async function fetchMyAccount() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_account', { p_restaurant: RESTAURANT });
  if (error) throw error;
  const a = data;
  if (!a) return { orders: [], bookings: [] };
  return {
    orders: a.orders.map((o) => ({
      number: `A ${o.order_no}`, branchName: '', service: o.service, channel: o.channel, payment: o.payment ?? 'cod', placedAt: o.placed_at,
      stage: (o.service === 'delivery' && o.status === 'ready' ? 'cooking' : STAGE[o.status]) ?? 'received', etaText: '', timeline: [],
      lines: [{ key: '0', slug: '', name: o.items ?? '', options: '', unitPrice: Number(o.total), quantity: 1 }],
      totals: { dishes: Number(o.total), discount: 0, delivery: 0, tax: 0, total: Number(o.total) }, customer: { name: '', phone: o.phone },
    })),
    bookings: a.bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').map((b) => toBooking({ ...b, floor: null, hold_minutes: 15, name: '', email: null, occasion: null, notes: null, channel: 'website' })),
  };
}

export async function fetchAddresses() {
  const supabase = await createClient();
  const { data, error } = await supabase.from('customer_addresses').select('id, label, line, icon').order('is_default', { ascending: false }).order('created_at');
  if (error) return [];
  return (data ?? []).map((a) => ({ id: a.id, label: a.label, line: a.line, icon: a.icon === 'office' ? 'office' : 'home' }));
}

export async function insertAddress(label, line) {
  const supabase = await createClient();
  const { data, error } = await supabase.from('customer_addresses').insert({ label, line }).select('id').single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function rpcStartPayment(number, pin) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('start_online_payment', { p_restaurant: RESTAURANT, p_order_no: digits(number), p_phone_last4: pin });
  if (error) throw new Error(error.message);
  const d = data;
  return { paymentId: d.payment_id, amount: Number(d.amount), method: d.method };
}
export async function rpcFinishTestPayment(paymentId, success) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('finish_test_payment', { p_restaurant: RESTAURANT, p_payment_id: paymentId, p_success: success });
  if (error) throw new Error(error.message);
  return data;
}
export async function rpcSwitchToCash(number, pin) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('switch_to_cash', { p_restaurant: RESTAURANT, p_order_no: digits(number), p_phone_last4: pin });
  if (error) throw new Error(error.message);
}
