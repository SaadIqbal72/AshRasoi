import 'server-only';
/**
 * Sample mode: a pretend restaurant so the screens can be tried without Supabase.
 * Password for every sample account: ashrasoi. Staff PINs are shown on the PIN screen.
 */
export const SAMPLE_PASSWORD = 'ashrasoi';

const ASH = { restaurantId: 'ash', restaurant: 'Ash Rasoi', slug: 'ash-rasoi' };
export const SAMPLE_PLACES = [
  { ...ASH, branchId: 'gulberg', branch: 'Gulberg', branchSlug: 'gulberg', hours: 'Open now, until 1:00 AM', isOpen: true, role: 'manager' },
  { ...ASH, branchId: 'dha-phase-5', branch: 'DHA Phase 5', branchSlug: 'dha-phase-5', hours: 'Open now, until 12:00 AM', isOpen: true, role: 'manager' },
  { ...ASH, branchId: 'johar-town', branch: 'Johar Town', branchSlug: 'johar-town', hours: 'Opens at 1:00 PM', isOpen: false, role: 'viewer' },
];

export const SAMPLE_STAFF = [
  { userId: 's-ayesha', name: 'Ayesha Khan', role: 'cashier', station: 'Till 2', pin: '2580', hasPin: true },
  { userId: 's-hamza', name: 'Hamza Ali', role: 'waiter', station: 'Tables 1 to 6', pin: '1357', hasPin: true },
  { userId: 's-sana', name: 'Sana Malik', role: 'waiter', station: 'Tables 7 to 12', pin: '2468', hasPin: true },
  { userId: 's-faisal', name: 'Faisal Butt', role: 'chef', station: 'Grill', pin: null, hasPin: false },
];

// wrong PIN tries per person, kept while the server runs
const tries = (globalThis.__dashPinTries ??= new Map());
export function sampleCheckPin(userId, pin) {
  const s = SAMPLE_STAFF.find((x) => x.userId === userId);
  if (!s) return { ok: false, reason: 'unknown' };
  if (!s.pin) return { ok: false, reason: 'no_pin' };
  const t = tries.get(userId) ?? { n: 0, until: 0 };
  if (t.until > Date.now()) return { ok: false, reason: 'locked', until: new Date(t.until).toISOString() };
  if (pin !== s.pin) {
    t.n += 1;
    if (t.n >= 5) { t.until = Date.now() + 5 * 60_000; t.n = 0; tries.set(userId, t); return { ok: false, reason: 'locked', triesLeft: 0 }; }
    tries.set(userId, t);
    return { ok: false, reason: 'wrong', triesLeft: 5 - t.n };
  }
  tries.delete(userId);
  return { ok: true, userId: s.userId, name: s.name, role: s.role, station: s.station };
}
