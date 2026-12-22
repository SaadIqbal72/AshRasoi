import 'server-only';
import type { TBellCard, TItem, TMenu, TVisit } from './types';
import { currentOrder, headline, minutesLeft } from './status';

/**
 * Bell at the table, built-in rules. It knows the menu and this table's orders.
 * It can suggest dishes (with Add buttons), say how long the food takes, and call the waiter.
 * When the n8n agent is connected, the route sends messages there first and uses this only as a backup.
 */
export type BellAction = 'waiter' | null;
export type TableBellReply = { text: string; cards?: TBellCard[]; action?: BellAction };

const MEAT = /chicken|mutton|beef|kebab|tikka|keema|fish|prawn|wings|steak|karahi|biryani|burger|wrap|pizza/i;
const isVeg = (i: TItem) => i.tags?.includes('vegetarian') || (!MEAT.test(`${i.name} ${i.short}`) && /daal|paneer|sabzi|salad|naan|roti|fries|lassi|chai|tea|margarita|jamun|kheer|raita|vegetable/i.test(`${i.name} ${i.short}`));
const isSpicy = (i: TItem) => i.tags?.includes('spicy') || /chilli|chili|spic|fire|hot/i.test(`${i.name} ${i.short}`);
const catOf = (m: TMenu, re: RegExp) => new Set(m.categories.filter((c) => re.test(c.name)).map((c) => c.id));
const best = (list: TItem[]) => [...list].filter((i) => i.available).sort((a, b) => Number(b.popular) - Number(a.popular) || b.rating - a.rating || b.ratings - a.ratings);
const words = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);

function dishCard(list: TItem[], qty: (i: TItem) => number = () => 1): TBellCard {
  return { type: 'dishes', dishes: list.map((i) => ({ id: i.id, name: i.name, short: i.short, price: i.price, image: i.image, quantity: qty(i), choose: i.groups.some((g) => !g.required || g.options.length > 1) })) };
}
const NUM: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, a: 1, an: 1 };

/** Finds dishes the guest named, with how many: "2 seekh kebab and a naan". */
function named(menu: TMenu, text: string) {
  const w = words(text);
  const found: { item: TItem; qty: number }[] = [];
  for (const item of menu.items) {
    const key = words(item.name).filter((x) => x.length > 2 && !['and', 'the', 'ash'].includes(x));
    // a dish counts when its most telling word is in the message (kebab, naan, lassi …)
    const hit = key.findIndex((k) => w.some((x) => x === k || (x.length > 3 && (x.startsWith(k) || k.startsWith(x)))));
    if (hit < 0) continue;
    const at = w.findIndex((x) => x === key[hit] || x.startsWith(key[hit]) || key[hit].startsWith(x));
    const before = w.slice(Math.max(0, at - 3), at).reverse().find((x) => /^\d{1,2}$/.test(x) || NUM[x]);
    found.push({ item, qty: Math.min(20, before ? Number(before) || NUM[before] : 1) });
  }
  // "seekh kebab" also matches "kebab" words in other dishes: keep the dishes with the most matching words
  const hits = (i: TItem) => words(i.name).filter((k) => w.includes(k));
  return found.filter((f) => {
    const mine = hits(f.item);
    // drop "Chicken tikka" when the guest said "chicken tikka wrap" and the wrap matched more words
    return !found.some((g) => g !== f && hits(g.item).length > mine.length && mine.every((x) => hits(g.item).includes(x)));
  }).slice(0, 4);
}

export function tableBell(raw: string, menu: TMenu, visit: TVisit): TableBellReply {
  const t = raw.toLowerCase();
  const people = Number(t.match(/(\d{1,2})\s*(people|persons|guests|of us|adults)/)?.[1] ?? 0);
  const quick = (options: string[]): TBellCard => ({ type: 'quick', options });

  if (visit.status === 'closed') return { text: 'This visit is closed. Thank you for coming! You can still see the bill and rate the food.', cards: [{ type: 'link', label: 'Rate the food', href: 'rate' }] };

  if (/(allerg|nut|peanut|gluten|lactose|dairy free)/.test(t))
    return { text: 'Your safety comes first, so please tell your waiter about any allergy before you order. I have called them to your table.', action: 'waiter' };
  if (/(waiter|water|napkin|tissue|spoon|fork|plate|clean|help me|someone|staff|manager)/.test(t))
    return { text: `Done. Your waiter is on the way to table ${visit.table}.`, action: 'waiter' };
  if (/(bill|cheque|check please|pay|payment|card machine|how much)/.test(t))
    return { text: `So far your table is at Rs ${visit.total.toLocaleString('en-PK')}. You can ask for the bill and pay by cash or card at the table.`, cards: [{ type: 'link', label: 'See the bill', href: 'bill' }] };
  if (/(how long|where is|status|ready|late|waiting|time left|my food|my order)/.test(t)) {
    const o = currentOrder(visit);
    if (!o) return { text: 'You have not sent an order yet. Shall I suggest something?', cards: [quick(['What do you recommend?', 'Something not spicy'])] };
    const h = headline(o, Date.now());
    const { left } = minutesLeft(o, Date.now());
    const text = o.status === 'new' ? `Order ${o.no} reached us. Staff accept it in a minute, then it takes about ${o.minutes} minutes.`
      : o.status === 'cooking' || o.status === 'accepted' ? (left > 0 ? `Order ${o.no} is ${o.status === 'cooking' ? 'on the charcoal' : 'accepted'}. About ${left} ${left === 1 ? 'minute' : 'minutes'} to go.` : `Order ${o.no} is nearly done. ${h.line}.`)
      : o.status === 'ready' ? `Order ${o.no} is ready, your waiter is bringing it now.` : o.status === 'served' ? 'Everything you ordered is served. Anything else?' : 'That order was stopped. Your waiter can tell you why.';
    return { text, cards: [{ type: 'link', label: 'Follow my order', href: 'order' }] };
  }

  const asked = named(menu, t);
  const wantsAdd = /(add|order|want|get|bring|i'?ll have|we'?ll have|give)/.test(t);
  if (asked.length && (wantsAdd || asked.length > 0 && !/(what is|tell me about|how is)/.test(t))) {
    const sold = asked.filter((a) => !a.item.available);
    const ok = asked.filter((a) => a.item.available);
    if (!ok.length) return { text: `Sorry, ${sold.map((s) => s.item.name).join(' and ')} is sold out right now. Here is what guests like instead.`, cards: [dishCard(best(menu.items).slice(0, 3))] };
    const total = ok.reduce((s, a) => s + a.item.price * a.qty, 0);
    return { text: `Here you go${sold.length ? ` (${sold.map((s) => s.item.name).join(', ')} is sold out)` : ''}. Tap Add to put it in your order, about Rs ${total.toLocaleString('en-PK')}.`, cards: [dishCard(ok.map((a) => a.item), (i) => ok.find((a) => a.item.id === i.id)!.qty)] };
  }
  if (asked.length && /(what is|tell me about|how is)/.test(t)) {
    const i = asked[0].item;
    return { text: `${i.name}: ${i.description || i.short}. About ${i.minutes} minutes${isSpicy(i) ? ', and it is spicy, we can make it mild' : ''}.`, cards: [dishCard([i])] };
  }

  if (/(not spicy|mild|less spicy|no chilli|kids|children|child)/.test(t)) {
    const list = best(menu.items.filter((i) => !isSpicy(i))).slice(0, 3);
    return { text: /kid|child/.test(t) ? 'These are gentle and good for children. We can also make a smaller plate, add it in the kitchen note.' : 'These are mild. Any dish can be made less spicy, just add a note.', cards: [dishCard(list)] };
  }
  if (/(spicy|hot|chilli|fire)/.test(t)) return { text: 'For heat, guests love these.', cards: [dishCard(best(menu.items.filter(isSpicy)).slice(0, 3))] };
  if (/(veg|vegetarian|no meat|meatless)/.test(t)) return { text: 'These have no meat.', cards: [dishCard(best(menu.items.filter(isVeg)).slice(0, 4))] };
  if (/(sweet|dessert|mithai|jamun|kheer)/.test(t)) {
    const c = catOf(menu, /sweet|dessert/i);
    return { text: 'Something sweet to finish.', cards: [dishCard(best(menu.items.filter((i) => c.has(i.categoryId))).slice(0, 3))] };
  }
  if (/(drink|thirsty|lassi|chai|tea|juice|cold|margarita|soft)/.test(t)) {
    const c = catOf(menu, /drink|beverage/i);
    return { text: 'Cold or hot, here are our drinks guests order most.', cards: [dishCard(best(menu.items.filter((i) => c.has(i.categoryId))).slice(0, 3))] };
  }
  if (/(recommend|suggest|popular|best|famous|special|what should|what to eat|hungry|surprise|first time)/.test(t) || people) {
    const mains = best(menu.items.filter((i) => catOf(menu, /karahi|charcoal|bbq|grill|rice|main/i).has(i.categoryId))).slice(0, 2);
    const bread = best(menu.items.filter((i) => catOf(menu, /bread|naan|roti/i).has(i.categoryId)))[0];
    const drink = best(menu.items.filter((i) => catOf(menu, /drink/i).has(i.categoryId)))[0];
    const n = people || 2;
    const list = [...mains, bread, drink].filter(Boolean) as TItem[];
    const qty = (i: TItem) => (i === bread ? n : i === drink ? n : Math.max(1, Math.ceil(n / 3)));
    return { text: `For ${n} ${n === 1 ? 'person' : 'people'}, this is what our guests love most${people ? ', with the amounts I would order' : ''}. Change anything you like.`, cards: [dishCard(list, qty), quick(['Something not spicy', 'Vegetarian', 'Something sweet'])] };
  }
  if (/(salam|hello|hi\b|hey|aoa|assalam)/.test(t)) return { text: `Wa alaikum salam, welcome to table ${visit.table}. How can I help?`, cards: [quick(['What do you recommend?', 'Order for 4 people', 'How long is my food?', 'Call the waiter'])] };
  if (/(thank|shukria|great|good)/.test(t)) return { text: 'My pleasure. Enjoy your meal!' };
  if (/(wifi|wi-fi|password|internet)/.test(t)) return { text: 'Your waiter has the Wi-Fi details. Shall I call them?', cards: [quick(['Call the waiter'])] };
  return { text: 'I can suggest dishes, add them to your order, tell you how long your food takes, or call your waiter.', cards: [quick(['What do you recommend?', 'Something not spicy', 'How long is my food?', 'Call the waiter'])] };
}
