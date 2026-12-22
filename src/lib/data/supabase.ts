import 'server-only';
/**
 * Reads the website data from Supabase. Used when NEXT_PUBLIC_DATA_SOURCE=supabase.
 * Everything goes through the security definer functions in supabase/migrations/*_website.sql.
 */
import { createClient } from '@/lib/supabase/server';
import type { Branch, DiningTable, Dish, Floor, HomeData, LiveSnapshot, TableStatus } from '@/types/domain';
import * as S from './static';

const RESTAURANT = 'ash-rasoi';
const FLOOR_IDS = ['ground', 'first', 'second'] as const;
const formatTime = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }) : undefined);

export async function fetchLiveSnapshot(branchSlug: string): Promise<LiveSnapshot> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_live_tables', { p_restaurant: RESTAURANT, p_branch: branchSlug });
  if (error) throw error;
  const tables: DiningTable[] = (data ?? []).map((r) => ({
    number: r.table_no, seats: r.seats, area: r.area, floorId: FLOOR_IDS[r.floor_level ?? 0] ?? 'ground',
    status: r.status as TableStatus, freeInMinutes: r.free_in_minutes ?? undefined, reservedFor: formatTime(r.reserved_for),
  }));
  const floors: Floor[] = FLOOR_IDS.map((id, level) => {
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

type HomeRow = {
  slides: { id: string; tab: string; eyebrow: string; title: string; title_italic: string; body: string; primary_label: string; primary_href: string; secondary_label: string | null; secondary_href: string | null; secondary_live: boolean; image_url: string; image_mobile_url: string }[];
  events: { id: string; title: string; body: string; image_url: string }[];
  review: { id: string; quote: string; author: string } | null;
  branches: { slug: string; name: string; address: string; phone: string; hours: string; image_url: string; is_open: boolean }[];
  dishes: { id: string; name: string; description: string; price: number; image_url: string | null; tall_image_url: string | null; category: string; is_signature: boolean; is_spicy: boolean; is_vegetarian: boolean; is_available: boolean }[];
};

/** Same order as the design: karahi, biryani in the middle, kebab. */
const sigOrder = (n: string) => { const i = ['karahi', 'biryani', 'kebab'].findIndex((k) => n.toLowerCase().includes(k)); return i < 0 ? 9 : i; };

export async function fetchHomeData(branchSlug: string): Promise<HomeData> {
  const supabase = await createClient();
  const [{ data, error }, live] = await Promise.all([
    supabase.rpc('get_home_content', { p_restaurant: RESTAURANT }),
    fetchLiveSnapshot(branchSlug),
  ]);
  if (error) throw error;
  const h = data as unknown as HomeRow;
  const toDish = (d: HomeRow['dishes'][number]): Dish => ({
    id: d.id, name: d.name, description: d.description, price: Number(d.price), image: d.tall_image_url ?? webImage(d.image_url),
    tags: [...(d.is_spicy ? ['spicy' as const] : []), ...(d.is_vegetarian ? ['vegetarian' as const] : [])], isAvailable: d.is_available,
  });
  const branches: Branch[] = h.branches.map((b) => ({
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
    signature: h.dishes.filter((d) => d.is_signature).sort((a, b) => sigOrder(a.name) - sigOrder(b.name)).map(toDish),
    // the short menu on the home page: two groups, four dishes each
    menu: [
      { id: 'charcoal', title: 'From the charcoal', dishes: h.dishes.filter((d) => ['Charcoal', 'Grill'].includes(d.category) && d.is_available).slice(0, 4).map(toDish) },
      { id: 'pot', title: 'From the pot', dishes: h.dishes.filter((d) => ['Karahi', 'Rice', 'Bread'].includes(d.category) && d.is_available).slice(0, 4).map(toDish) },
    ],
    events: h.events.map((e) => ({ id: e.id, title: e.title, text: e.body, image: e.image_url })),
    review: h.review ? { ...h.review, isSample: false } : S.review,
    branches,
  };
}

// ======================================================================
// Menu, orders, bookings, messages and accounts
// ======================================================================
import type { Address, Booking, CartLine, Channel, MenuCategory, MenuItem, OrderStage, PaymentKind, PlacedOrder, ServiceMode } from '@/types/domain';
import type { BookingInput, OrderInput } from './orders';
import type { GuestMessage } from './messages';
import { addMinutes } from '@/lib/time';

/** The ordering app keeps dish photos in /dishes, the website keeps the same photos in /images/menu. */
export const webImage = (u: string | null | undefined) => (u ? u.replace(/^\/dishes\//, '/images/menu/') : undefined);
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });

type MenuRow = {
  categories: { id: string; name: string }[];
  items: { id: string; slug: string; name: string; short: string; description: string; price: number; image_url: string | null; large_image_url: string | null;
    category_id: string; is_popular: boolean; is_spicy: boolean; is_vegetarian: boolean; is_available: boolean; back_at: string | null; minutes: number;
    groups: { id: string; name: string; required: boolean; options: { id: string; name: string; price: number }[] | null }[] }[];
};

export async function fetchMenu(): Promise<{ categories: MenuCategory[]; items: MenuItem[] }> {
  // the menu is the same for everyone, so no sign-in cookies are needed (this also works during the build)
  const supabase = (await import('@/lib/supabase/public')).createPublicClient();
  const { data, error } = await supabase.rpc('get_menu_web', { p_restaurant: RESTAURANT });
  if (error) throw error;
  const m = data as unknown as MenuRow;
  const items: MenuItem[] = m.items.map((r) => {
    const size = r.groups.find((g) => g.required);
    const extras = r.groups.filter((g) => !g.required).flatMap((g) => g.options ?? []);
    return {
      id: r.slug, slug: r.slug, name: r.name, description: r.short, longDescription: r.description || undefined, price: Number(r.price),
      image: webImage(r.image_url), largeImage: r.large_image_url ?? undefined,
      tags: [...(r.is_spicy ? ['spicy' as const] : []), ...(r.is_vegetarian ? ['vegetarian' as const] : [])],
      isAvailable: r.is_available, backAt: r.back_at ?? undefined, minutes: r.minutes,
      categoryIds: [...(r.is_popular ? ['loved'] : []), r.category_id],
      sizes: size?.options?.map((o) => ({ id: o.id, label: o.name, price: Number(r.price) + Number(o.price) })),
      extras: extras.length ? extras.map((o) => ({ id: o.id, label: o.name, price: Number(o.price) })) : undefined,
    };
  });
  // "Good with a full table": popular bread, drinks and sides
  const sideCats = new Set(m.categories.filter((c) => ['Bread', 'Drinks', 'Sides'].includes(c.name)).map((c) => c.id));
  const pairs = items.filter((i) => i.isAvailable && i.categoryIds.some((c) => sideCats.has(c))).slice(0, 3).map((i) => i.slug);
  items.forEach((i) => { if (!sideCats.has(i.categoryIds.at(-1)!)) i.pairsWith = pairs; });
  return { categories: [{ id: 'loved', label: 'Most loved' }, ...m.categories.map((c) => ({ id: c.id, label: c.name }))], items };
}

type OrderRow = {
  payment_status?: 'unpaid' | 'pending' | 'paid' | 'failed'; table_no?: number | null;
  order_no: number; branch: string; service: ServiceMode; status: string; channel: Channel; payment: PaymentKind | null; name: string; phone: string; email: string | null;
  address: string | null; rider_note: string | null; placed_at: string; scheduled_for: string | null; estimated_minutes: number; code: string | null;
  dishes: number; discount: number; delivery: number; tax: number; total: number; rider_name: string | null; rider_phone: string | null;
  lines: { name: string; options: string; quantity: number; unit_price: number; slug: string | null; image_url: string | null }[] | null;
  events: { status: string; at: string }[] | null;
};

const STAGE: Record<string, OrderStage> = { new: 'received', accepted: 'received', cooking: 'cooking', ready: 'ready', on_the_way: 'on_the_way', delivered: 'delivered', served: 'delivered', cancelled: 'cancelled' };

function toOrder(o: OrderRow): PlacedOrder {
  let stage = STAGE[o.status] ?? 'received';
  if (o.service === 'delivery' && stage === 'ready') stage = 'cooking';
  const at = (s: string[]) => { const e = o.events?.find((x) => s.includes(x.status)); return e ? clock(e.at) : undefined; };
  const eta = clock(new Date(new Date(o.placed_at).getTime() + o.estimated_minutes * 60000).toISOString());
  const timeline: PlacedOrder['timeline'] = [
    { stage: 'received', label: 'Order received', at: at(['new']) ?? clock(o.placed_at) },
    { stage: 'cooking', label: 'On the fire', at: at(['cooking', 'accepted']) },
    ...(o.service === 'delivery'
      ? [{ stage: 'on_the_way' as const, label: 'On the way', at: at(['on_the_way']) }, { stage: 'delivered' as const, label: 'At your door', at: at(['delivered', 'served']) ?? `About ${eta}` }]
      : [{ stage: 'ready' as const, label: o.service === 'pickup' ? 'Ready to pick up' : 'Served at your table', at: at(['ready', 'served']) ?? `About ${eta}` }]),
  ];
  const lines: CartLine[] = (o.lines ?? []).map((l, k) => ({ key: `${k}`, slug: l.slug ?? '', name: l.name, image: webImage(l.image_url), options: l.options, unitPrice: Number(l.unit_price), quantity: l.quantity }));
  return {
    number: `A ${o.order_no}`, branchName: `Ash Rasoi, ${o.branch}`, service: o.service, lines, code: o.code ?? undefined,
    totals: { dishes: Number(o.dishes), discount: Number(o.discount), delivery: Number(o.delivery), tax: Number(o.tax), total: Number(o.total) },
    payment: o.payment ?? 'cod', paymentStatus: o.payment_status, table: o.table_no ?? undefined, channel: o.channel, customer: { name: o.name, phone: o.phone, email: o.email ?? undefined },
    address: o.address ?? undefined, riderNote: o.rider_note ?? undefined, placedAt: o.placed_at, stage, timeline,
    etaText: o.scheduled_for ? `Scheduled for ${clock(o.scheduled_for)}` : o.service === 'delivery' ? `At your door around ${eta}` : o.service === 'pickup' ? `Ready to pick up around ${eta}` : `On your table around ${eta}`,
    rider: o.rider_name ? { name: o.rider_name, phone: o.rider_phone ?? '' } : undefined,
  };
}

const digits = (n: string) => Number(n.replace(/\D/g, ''));
const last4 = (p: string) => p.replace(/\D/g, '').slice(-4);

/** "9:00 PM" today in Lahore, as an ISO time. Pakistan has no daylight saving. */
export function karachiTime(time: string, dayOffset = 0) {
  const now = new Date(Date.now() + 5 * 3600000 + dayOffset * 86400000);
  const m = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return null;
  const h = (+m[1] % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${now.toISOString().slice(0, 10)}T${String(h).padStart(2, '0')}:${m[2]}:00+05:00`;
}

export async function savePlacedOrder(i: OrderInput, branchSlug: string): Promise<PlacedOrder> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('place_web_order', {
    p_restaurant: RESTAURANT, p_branch: branchSlug, p_request_id: i.requestId ?? crypto.randomUUID(), p_service: i.service,
    p_items: i.lines.map((l) => ({ slug: l.slug, quantity: l.quantity, options: [l.sizeId, ...(l.extraIds ?? [])].filter((x): x is string => !!x), note: l.note ?? null })),
    p_name: i.name, p_phone: i.phone, p_payment: i.payment, p_email: i.email, p_address: i.address, p_rider_note: i.riderNote,
    p_table_no: i.table, p_scheduled_for: i.when === 'later' && i.laterTime ? karachiTime(i.laterTime) ?? undefined : undefined, p_code: i.code, p_channel: i.channel ?? 'website',
  });
  if (error) throw new Error(error.message);
  const no = (data as { order_no: number }).order_no;
  const order = await fetchOrder(`A ${no}`, last4(i.phone));
  if (!order) throw new Error('The order was saved but could not be read back. Please call us.');
  return order;
}

export async function fetchOrder(number: string, pin?: string): Promise<PlacedOrder | null> {
  const n = digits(number);
  if (!n) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_web_order', { p_restaurant: RESTAURANT, p_order_no: n, p_phone_last4: pin });
  if (error) throw error;
  return data ? toOrder(data as unknown as OrderRow) : null;
}

type ResRow = { booking_no: number; branch: string; table_no: number; area: string; floor: string | null; starts_at: string; hold_minutes: number; party_size: number; name: string; phone: string; email: string | null; occasion: string | null; notes: string | null; channel: Channel };

function toBooking(r: ResRow): Booking {
  const start = new Date(r.starts_at), today = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10), day = new Date(start.getTime() + 5 * 3600000).toISOString().slice(0, 10);
  const time = clock(r.starts_at);
  return {
    number: String(r.booking_no), branchName: `Ash Rasoi, ${r.branch}`, table: r.table_no, floorName: r.floor ?? '', area: r.area,
    dateText: day === today ? 'Tonight' : start.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Karachi' }),
    time, guests: r.party_size, name: r.name, phone: r.phone, email: r.email ?? undefined, occasion: r.occasion ?? undefined, note: r.notes ?? undefined,
    holdUntil: addMinutes(time, r.hold_minutes), channel: r.channel,
  };
}

export async function saveReservation(i: BookingInput, branchSlug: string): Promise<{ ok: true; booking: Booking } | { ok: false; reason: 'taken' | 'too_many' | 'past'; message?: string }> {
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

export async function fetchReservation(number: string, pin?: string): Promise<Booking | null> {
  const n = digits(number);
  if (!n) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_reservation', { p_restaurant: RESTAURANT, p_booking_no: n, p_phone_last4: pin });
  if (error) throw error;
  return data ? toBooking(data as unknown as ResRow) : null;
}

export async function saveGuestMessage(m: GuestMessage): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc('send_guest_message', {
    p_restaurant: RESTAURANT, p_kind: m.kind, p_name: m.name, p_phone: m.phone, p_message: m.message, p_reference: m.orderNumber, p_branch: m.extra?.branch, p_details: m.extra ?? {},
  });
  if (error) throw new Error(error.message);
}

export async function fetchBranches(): Promise<Branch[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_home_content', { p_restaurant: RESTAURANT });
  if (error) throw error;
  return (data as unknown as HomeRow).branches.map((b) => ({ id: b.slug, slug: b.slug, name: b.name, address: b.address, hours: b.hours, phone: b.phone, image: b.image_url, isOpen: b.is_open, liveNote: b.is_open ? 'Open now' : 'Opens at 1:00 PM' }));
}

type AccountRow = { orders: { order_no: number; status: string; service: ServiceMode; channel: Channel; payment: PaymentKind | null; placed_at: string; total: number; phone: string; items: string | null }[]; bookings: (ResRow & { status: string })[] } | null;

export async function fetchMyAccount(): Promise<{ orders: PlacedOrder[]; bookings: Booking[] }> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('get_my_account', { p_restaurant: RESTAURANT });
  if (error) throw error;
  const a = data as unknown as AccountRow;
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

export async function fetchAddresses(): Promise<Address[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from('customer_addresses').select('id, label, line, icon').order('is_default', { ascending: false }).order('created_at');
  if (error) return [];
  return (data ?? []).map((a) => ({ id: a.id, label: a.label, line: a.line, icon: a.icon === 'office' ? 'office' : 'home' }));
}

export async function insertAddress(label: string, line: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from('customer_addresses').insert({ label, line }).select('id').single();
  if (error) throw new Error(error.message);
  return data.id;
}

export async function rpcStartPayment(number: string, pin: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('start_online_payment', { p_restaurant: RESTAURANT, p_order_no: digits(number), p_phone_last4: pin });
  if (error) throw new Error(error.message);
  const d = data as { payment_id: string; amount: number; method: PaymentKind };
  return { paymentId: d.payment_id, amount: Number(d.amount), method: d.method };
}
export async function rpcFinishTestPayment(paymentId: string, success: boolean) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc('finish_test_payment', { p_restaurant: RESTAURANT, p_payment_id: paymentId, p_success: success });
  if (error) throw new Error(error.message);
  return data as unknown as 'paid' | 'failed' | 'pending';
}
export async function rpcSwitchToCash(number: string, pin: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('switch_to_cash', { p_restaurant: RESTAURANT, p_order_no: digits(number), p_phone_last4: pin });
  if (error) throw new Error(error.message);
}
