import 'server-only';
import { db, img } from '@/dashboard/waiter-and-cashier/lib/data';
import * as B from './sample-bell';

/** Who may open the AI insights screens, and who may change Bell. The database checks the same. */
export const canSee = (role) => ['owner', 'manager', 'cashier'].includes(role);
export const canEdit = (role) => ['owner', 'manager'].includes(role);

export async function getOverview(branchId) {
  return db.isSupabase() ? db.rpc('dash_bell_overview', { p_branch: branchId }) : B.sampleOverview();
}
export async function getChats(branchId, filter, search) {
  return db.isSupabase() ? db.rpc('dash_bell_chats', { p_branch: branchId, p_filter: filter, p_search: search }) : B.sampleChats(filter, search);
}
export async function getChat(chatId) {
  return db.isSupabase() ? db.rpc('dash_bell_chat', { p_chat: chatId }) : B.sampleChat(chatId);
}
export async function getWorkflow(branchId) {
  return db.isSupabase() ? db.rpc('dash_bell_workflow', { p_branch: branchId }) : B.sampleWorkflow();
}
export async function getRatings(branchId, days) {
  const d = db.isSupabase() ? await db.rpc('dash_meal_ratings', { p_branch: branchId, p_days: days }) : B.sampleRatings();
  return { ...d, dishes: d.dishes.map((x) => ({ ...x, image: img(x.image), price: Number(x.price), avg: x.avg == null ? null : Number(x.avg), count: Number(x.count ?? 0) })) };
}

export const bell = { sample: B };
