import 'server-only';
import { db, img } from '@/dashboard/waiter-and-cashier/lib/data';
import { BOSS_ROLES } from './options';
import * as S from './sample-business';
import { slides as sampleSlides } from '@/global/lib/data/static';
import { mergeSiteContent } from '@/global/lib/data/site-content';

/** Reading Dashboard, Customers, Branches and Settings: from the database, or made-up numbers in sample mode. */

const sb = () => db.isSupabase();
const n = (v) => (v == null ? null : Number(v));

export const canSee = (role) => BOSS_ROLES.includes(role);

export async function getHome(branchId) {
  const d = sb() ? await db.rpc('dash_home', { p_branch: branchId }) : S.sampleHome();
  return {
    ...d, sample: !sb(),
    sales: Number(d.sales), salesYesterday: Number(d.salesYesterday), orders: Number(d.orders), ordersYesterday: Number(d.ordersYesterday),
    guests: Number(d.guests), lastWeekTotal: Number(d.lastWeekTotal), waitlist: Number(d.waitlist), rota: Number(d.rota),
    byService: Object.fromEntries(Object.entries(d.byService ?? {}).map(([k, v]) => [k, Number(v)])),
    byHour: d.byHour.map((h) => ({ hour: Number(h.hour), today: Number(h.today), lastWeek: Number(h.lastWeek) })),
    top: d.top.map((t) => ({ ...t, image: img(t.image), qty: Number(t.qty), sales: Number(t.sales) })),
    recent: d.recent.map((o) => ({ ...o, total: Number(o.total) })),
    kitchen: Object.fromEntries(Object.entries(d.kitchen ?? {}).map(([k, v]) => [k, Number(v)])),
    tables: { total: Number(d.tables?.total ?? 0), busy: Number(d.tables?.busy ?? 0) },
    bookings: { count: Number(d.bookings?.count ?? 0), guests: Number(d.bookings?.guests ?? 0), next: d.bookings?.next ?? [] },
    staff: { on: Number(d.staff?.on ?? 0), people: d.staff?.people ?? [] },
    attention: Object.fromEntries(Object.entries(d.attention ?? {}).map(([k, v]) => [k, Number(v)])),
    branches: d.branches.map((b) => ({ ...b, sales: Number(b.sales), orders: Number(b.orders) })),
  };
}

export async function getCustomers(branchId, { search = '', filter = 'all', sort = 'recent', page = 1 } = {}) {
  const limit = 20, offset = (Math.max(1, page) - 1) * limit;
  const d = sb()
    ? await db.rpc('dash_customers', { p_branch: branchId, p_search: search || null, p_filter: filter, p_sort: sort, p_limit: limit, p_offset: offset })
    : S.sampleCustomers({ search, filter, sort, limit, offset });
  return {
    sample: !sb(), limit, page,
    total: Number(d.total), new: Number(d.new), returning: Number(d.returning), buyers: Number(d.buyers), avgSpend: Number(d.avgSpend), matched: Number(d.matched),
    list: d.list.map((c) => ({ ...c, orders: Number(c.orders), bookings: Number(c.bookings), spent: Number(c.spent) })),
  };
}

export async function getCustomer(branchId, key) {
  const d = sb() ? await db.rpc('dash_customer', { p_branch: branchId, p_key: key }) : S.sampleCustomer(key);
  if (!d) return null;
  return {
    ...d, orders: Number(d.orders), spent: Number(d.spent), rating: n(d.rating), ratings: Number(d.ratings ?? 0),
    favourites: d.favourites.map((f) => ({ ...f, image: img(f.image), qty: Number(f.qty) })),
    history: d.history.map((h) => ({ ...h, total: Number(h.total) })),
  };
}

export async function getBranches(branchId) {
  const d = sb() ? await db.rpc('dash_branches', { p_branch: branchId }) : S.sampleBranches(branchId);
  const nums = ['today', 'ordersToday', 'month', 'ordersMonth', 'tables', 'floors', 'staff', 'onShift', 'busy'];
  return {
    ...d, sample: !sb(),
    branches: d.branches.map((b) => ({ ...b, image: img(b.image), lat: n(b.lat), lng: n(b.lng), ...Object.fromEntries(nums.map((k) => [k, Number(b[k] ?? 0)])) })),
  };
}

export async function getSettings(branchId) {
  const d = sb() ? await db.rpc('dash_settings', { p_branch: branchId }) : S.sampleSettings();
  return {
    ...d, sample: !sb(),
    restaurant: { ...d.restaurant, taxRate: Number(d.restaurant.taxRate), deliveryFee: Number(d.restaurant.deliveryFee) },
    codes: d.codes.map((c) => ({ ...c, percent: Number(c.percent), uses: Number(c.uses), given: Number(c.given) })),
    counts: Object.fromEntries(Object.entries(d.counts ?? {}).map(([k, v]) => [k, Number(v)])),
  };
}

/** Website wording for Dashboard > Website: the home slides and the About, Events and Gallery text as the site shows it now. */
export async function getWebsite(restaurantId) {
  const d = sb() ? await db.rpc('dash_site_content', { p_restaurant: restaurantId })
    : { content: {}, updatedAt: null, slides: sampleSlides.map((s) => ({ id: s.id, tab: s.tab, eyebrow: s.eyebrow, title: s.title, titleItalic: s.titleItalic, text: s.text, primaryLabel: s.primary.label, secondaryLabel: s.secondary?.label ?? '', image: s.image, published: true })) };
  const content = mergeSiteContent(d.content);
  // the first number counts itself from the opening year unless someone typed one; the editor shows what was typed
  content.about.facts[0].value = String(d.content?.about?.facts?.[0]?.value ?? '').trim();
  return { sample: !sb(), updatedAt: d.updatedAt, content, slides: (d.slides ?? []).map((s) => ({ ...s, secondaryLabel: s.secondaryLabel ?? '' })) };
}
