'use server';
import { revalidatePath } from 'next/cache';
import { db, staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { bell, canEdit, canSee } from './data';

const PATHS = ['/dashboard/ai', '/dashboard/ai/conversations', '/dashboard/ai/workflow', '/dashboard/ai/ratings'];
const run = async (f) => {
  try { const data = await f(); PATHS.forEach((p) => revalidatePath(p)); return { ok: true, data }; }
  catch (e) { return { ok: false, error: e.message || 'Something went wrong. Please try again.' }; }
};
const SWITCHES = ['paused', 'book_table', 'plan_event', 'share_ratings', 'answer_menu', 'ask_rating', 'call_person'];
const ID = /^[\w-]{1,60}$/;

async function editor() {
  const ctx = await staffContext('/dashboard/ai');
  if (!canEdit(ctx.branch.role)) throw new Error('Only owners and managers can change Bell');
  return ctx;
}

/** Pause Bell, or turn one of its skills on or off. */
export async function switchAction(key, on) {
  if (!SWITCHES.includes(key)) return { ok: false, error: 'Unknown switch' };
  return run(async () => {
    const { branch } = await editor();
    return db.isSupabase() ? db.rpc('dash_bell_switch', { p_restaurant: branch.restaurantId, p_key: key, p_on: !!on }) : bell.sample.sampleSwitch(key, !!on);
  });
}

/** Bell's instructions, languages, memory and opening line (Workflow screen). */
export async function saveSettingsAction(input) {
  const p = {
    instructions: String(input?.instructions ?? '').trim().slice(0, 2000), languages: String(input?.languages ?? 'Urdu and English').slice(0, 60),
    memory: Math.round(Number(input?.memory)) || 20, openingLine: String(input?.openingLine ?? '').trim().slice(0, 160),
  };
  if (p.instructions.length < 10) return { ok: false, error: 'Write a few lines of instructions' };
  if (p.memory < 5 || p.memory > 100) return { ok: false, error: 'Bell remembers between 5 and 100 messages' };
  return run(async () => {
    const { branch } = await editor();
    return db.isSupabase() ? db.rpc('dash_bell_save', { p_restaurant: branch.restaurantId, p_instructions: p.instructions, p_languages: p.languages, p_memory: p.memory, p_opening: p.openingLine }) : bell.sample.sampleSave(p);
  });
}

/** Take over a chat to write yourself, or hand it back to Bell. */
export async function takeOverAction(chatId, on) {
  if (!ID.test(String(chatId))) return { ok: false, error: 'Chat not found' };
  return run(async () => {
    const { branch } = await staffContext('/dashboard/ai/conversations');
    if (!canSee(branch.role)) throw new Error('Only owners, managers and cashiers can write to guests');
    return db.isSupabase() ? db.rpc('dash_bell_take_over', { p_chat: chatId, p_on: !!on }) : bell.sample.sampleTakeOver(chatId, !!on);
  });
}

export async function replyAction(chatId, text) {
  const t = String(text ?? '').trim().slice(0, 1000);
  if (!ID.test(String(chatId))) return { ok: false, error: 'Chat not found' };
  if (!t) return { ok: false, error: 'Write a message' };
  return run(async () => {
    await staffContext('/dashboard/ai/conversations');
    return db.isSupabase() ? db.rpc('dash_bell_reply', { p_chat: chatId, p_text: t }) : bell.sample.sampleReply(chatId, t);
  });
}

/** One chat, for the middle and right columns of Conversations. */
export async function chatAction(chatId) {
  if (!ID.test(String(chatId))) return { ok: false, error: 'Chat not found' };
  try {
    await staffContext('/dashboard/ai/conversations');
    const { getChat } = await import('./data');
    return { ok: true, data: await getChat(chatId) };
  } catch (e) { return { ok: false, error: e.message }; }
}

/** Whether Bell may suggest a dish (Meal ratings screen). */
export async function suggestAction(itemId, on) {
  if (!ID.test(String(itemId))) return { ok: false, error: 'Dish not found' };
  return run(async () => {
    await editor();
    return db.isSupabase() ? db.rpc('dash_bell_suggest', { p_item: itemId, p_on: !!on }) : bell.sample.sampleSuggest(itemId, !!on);
  });
}

/** "Test with a message": asks Bell the way a guest would, without saving the chat. */
export async function testMessageAction(text) {
  const t = String(text ?? '').trim().slice(0, 600);
  if (!t) return { ok: false, error: 'Write a message' };
  await staffContext('/dashboard/ai/workflow');
  const hook = process.env.N8N_BELL_WEBHOOK_URL;
  const started = Date.now();
  try {
    if (hook) {
      const r = await fetch(hook, {
        method: 'POST', headers: { 'content-type': 'application/json', ...(process.env.N8N_BELL_SECRET ? { 'x-bell-secret': process.env.N8N_BELL_SECRET } : {}) },
        body: JSON.stringify({ sessionId: `test-${crypto.randomUUID()}`, message: t, history: [{ from: 'guest', text: t }], guest: null, test: true }),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) throw new Error(`n8n answered ${r.status}`);
      const d = await r.json();
      return { ok: true, data: { text: String(d.text ?? '…'), ms: Date.now() - started, via: 'n8n' } };
    }
    return { ok: true, data: { text: 'n8n is not connected yet, so the website uses simple built-in answers. Add N8N_BELL_WEBHOOK_URL to test the real agent.', ms: Date.now() - started, via: 'built-in' } };
  } catch (e) { return { ok: false, error: `Bell did not answer: ${e.message}` }; }
}
