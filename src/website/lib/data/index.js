/**
 * Data access for the website. Pages call these functions only, never Supabase directly.
 * Today they return the sample data. Set NEXT_PUBLIC_DATA_SOURCE=supabase to read the database.
 */
import * as S from '@/global/lib/data/static';
import { isSupabaseConfigured } from '@/global/lib/supabase/config';
import { unstable_rethrow } from 'next/navigation';
import { mergeSiteContent } from '@/global/lib/data/site-content';

const useSupabase = () => process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' && isSupabaseConfigured();
export const defaultBranch = process.env.NEXT_PUBLIC_DEFAULT_BRANCH ?? 'gulberg';

export function staticLiveSnapshot(branchId = defaultBranch, booked = [], seated = []) {
  // tables where guests scanned the QR code and opened a visit show people
  // bookings made on the website (sample mode keeps them in memory) show as reserved straight away
  const tables = S.tables.map((t) => {
    if (seated.includes(t.number)) return { ...t, status: 'seated', reservedFor: undefined };
    const b = booked.find((x) => x.table === t.number); return b && t.status === 'free' ? { ...t, status: 'reserved', reservedFor: b.time } : t;
  });
  const busy = tables.filter((t) => t.status === 'seated' || t.status === 'soon');
  return { branchId, guestsInside: busy.reduce((a, t) => a + Math.round(t.seats * 0.8), 0), tablesFree: tables.filter((t) => t.status === 'free').length,
    nextTableInMinutes: 0, floors: S.floors, tables, updatedAt: new Date().toISOString() };
}

async function sampleBookedTonight() {
  const { listAccount } = await import('./orders');
  return (await listAccount()).bookings.filter((b) => b.dateText === 'Tonight').map((b) => ({ table: b.table, time: b.time }));
}

export async function getLiveSnapshot(branchSlug = defaultBranch) {
  if (useSupabase()) {
    const { fetchLiveSnapshot } = await import('./supabase');
    return fetchLiveSnapshot(branchSlug);
  }
  const { sampleSeatedTables } = await import('@/global/lib/table-data');
  return staticLiveSnapshot(branchSlug, await sampleBookedTonight(), branchSlug === defaultBranch ? sampleSeatedTables() : []);
}

export async function getHomeData(branchSlug = defaultBranch) {
  if (useSupabase()) {
    const { fetchHomeData } = await import('./supabase');
    return fetchHomeData(branchSlug);
  }
  return {
    site: S.site, slides: S.slides, live: await getLiveSnapshot(branchSlug), signature: S.signature,
    menu: S.menu, events: S.events, review: S.review, reviews: S.reviews, gallery: S.gallery, branches: S.branches,
  };
}

export async function getChrome(branchSlug = defaultBranch) {
  const branchList = useSupabase() ? (await import('./supabase')).fetchBranches() : Promise.resolve(S.branches);
  const [live, list] = await Promise.all([getLiveSnapshot(branchSlug), branchList]);
  const home = { site: S.site, branches: list.map((b) => (b.slug === branchSlug ? { ...b, liveNote: `${live.tablesFree} tables free now` } : b)) };
  const branch = home.branches.find((b) => b.slug === branchSlug) ?? home.branches[0];
  return { site: home.site, branches: home.branches, tablesFree: live.tablesFree, branchName: `${home.site.name}, ${branch.name}` };
}

/** About, Events and Gallery wording: what the owner saved on Dashboard > Website, on top of the written defaults. */
export async function getSiteContent() {
  if (!useSupabase()) return mergeSiteContent({});
  try { return mergeSiteContent(await (await import('./supabase')).fetchSiteContent()); }
  catch (e) {
    unstable_rethrow(e); // Next's own signals (this page reads cookies, so it is rendered on every visit) must pass through
    console.error('[site content]', e.message); return mergeSiteContent({}); // the page still shows, with the default wording
  }
}

export async function getMenu() {
  if (useSupabase()) {
    const { fetchMenu } = await import('./supabase');
    return fetchMenu();
  }
  const C = await import('@/global/lib/data/catalog');
  return { categories: C.categories, items: C.menuItems };
}

export async function getMenuItem(slug) {
  const { items } = await getMenu();
  const item = items.find((m) => m.slug === slug) ?? null;
  const pairs = item?.pairsWith?.map((s) => items.find((m) => m.slug === s)).filter((m) => !!m) ?? [];
  return { item, pairs };
}

/** Saved addresses of the signed-in guest. Empty when nobody is signed in. */
export async function getSavedAddresses() {
  const { getGuest } = await import('@/website/lib/auth/session');
  const g = await getGuest();
  if (!g) return [];
  return (await import('./orders')).listAddresses(g.email);
}
