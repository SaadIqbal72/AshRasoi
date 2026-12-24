import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { isSupabase } from '@/dashboard/lib/mode';
import { getBranch, getOperator, getPlaces, getStaffUser } from '@/dashboard/lib/session';
import * as S from './sample-store';

/** Pictures: the database keeps "/dishes/x.jpg", the files live in /images/menu. */
export const img = (u) => (u ? String(u).replace(/^\/dishes\//, '/images/menu/') : null);
const fixOrder = (o) => ({ ...o, total: Number(o.total ?? 0), items: (o.items ?? []).map((i) => ({ ...i, image: img(i.image), unitPrice: Number(i.unitPrice), lineTotal: Number(i.lineTotal) })) });

/** Who and where, for every waiter and cashier screen. Sends people to sign in or choose a branch. */
export async function staffContext(fallback) {
  // the page that was really asked for (set by the proxy), so sign-in comes back to it and not to the layout's default
  const asked = (await headers()).get('x-dash-path');
  const next = asked && /^\/dashboard(\/(?!sign-in|setup|branch|pin|forgot|verify|create-account|new-password|password-changed)|$|\?)/.test(asked) ? asked : fallback;
  const user = await getStaffUser();
  if (!user) redirect(`/dashboard/sign-in?next=${encodeURIComponent(next ?? '/dashboard/live-tables')}`);
  const places = await getPlaces();
  if (!places.length) redirect('/dashboard/setup');
  const branch = await getBranch(places);
  if (!branch) redirect(`/dashboard/branch?next=${encodeURIComponent(next ?? '/dashboard/live-tables')}`);
  const operator = await getOperator();
  return { user, places, branch, operator, who: operator?.name ?? user.name, sample: !isSupabase() };
}

async function rpc(name, args) {
  const { dashClient } = await import('@/dashboard/lib/supabase');
  const supabase = await dashClient();
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message?.length < 140 ? error.message : 'Something went wrong. Please try again.');
  return data;
}

export async function getLive(branchId) {
  const d = isSupabase() ? await rpc('dash_live', { p_branch: branchId }) : S.sampleLive();
  return { ...d, orders: d.orders.map(fixOrder), top: (d.top ?? []).map((t) => ({ ...t, image: img(t.image), qty: Number(t.qty) })), kpi: { ...d.kpi, sales: Number(d.kpi?.sales ?? 0) } };
}

/** Today's orders that left the kitchen (served, picked up, with the rider, delivered), newest first. */
export async function getServed(branchId) {
  const d = isSupabase() ? await rpc('dash_kitchen_served', { p_branch: branchId }) : S.sampleServed();
  return (d ?? []).map(fixOrder);
}

export async function getOrders(branchId, { filter = 'all', search = '', page = 1 } = {}) {
  const limit = 10, offset = (Math.max(1, page) - 1) * limit;
  const d = isSupabase() ? await rpc('dash_orders', { p_branch: branchId, p_filter: filter, p_search: search, p_limit: limit, p_offset: offset }) : S.sampleOrders(filter, search, limit, offset);
  return { ...d, orders: d.orders.map(fixOrder), kpi: { ...d.kpi, sales: Number(d.kpi?.sales ?? 0) }, limit, page };
}

export async function getOrder(orderId) {
  return fixOrder(isSupabase() ? await rpc('dash_order', { p_order: orderId }) : S.sampleOrder(orderId));
}

export async function getTillMenu(branchId) {
  const d = isSupabase() ? await rpc('dash_menu', { p_branch: branchId }) : S.sampleMenu();
  return { categories: d.categories, items: d.items.map((m) => ({ ...m, price: Number(m.price), image: img(m.image), groups: m.groups.map((g) => ({ ...g, options: g.options.map((o) => ({ ...o, price: Number(o.price) })) })) })) };
}

/** People on the team of this restaurant. Only owners and managers may see it. */
export async function getTeam(branch) {
  return isSupabase() ? await rpc('dash_team', { p_restaurant: branch.restaurantId }) : S.sampleTeam(branch.role);
}

export const db = { rpc, isSupabase, sample: S };
