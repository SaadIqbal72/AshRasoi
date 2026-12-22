/** Small checks shared by the forms and the server actions. Plain words, no codes. */
export const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v ?? '').trim());

/** "+92 300 5550164" or "03005550164" -> "0300 555 0164" (Pakistan mobile). */
export function formatPhone(raw) {
  let d = String(raw ?? '').replace(/\D/g, '');
  if (d.startsWith('92') && d.length > 10) d = '0' + d.slice(2);
  d = d.slice(0, 11);
  return [d.slice(0, 4), d.slice(4, 7), d.slice(7)].filter(Boolean).join(' ');
}
export const isPhone = (v) => /^03\d{9}$/.test(String(v ?? '').replace(/\D/g, '').replace(/^92/, '0'));
/** For Supabase phone sign in: "03005550164" -> "+923005550164". */
export const toE164 = (v) => '+92' + String(v ?? '').replace(/\D/g, '').replace(/^92/, '').replace(/^0/, '');

/** 0 to 4, and a hint to make it stronger. */
export function passwordStrength(pw) {
  const p = String(pw ?? '');
  if (!p) return { score: 0, label: '', hint: 'At least 8 letters and numbers' };
  let score = 0;
  if (p.length >= 8) score++;
  if (/[a-z]/i.test(p) && /\d/.test(p)) score++;
  if (p.length >= 12) score++;
  if (/[^a-z0-9]/i.test(p)) score++;
  if (p.length < 8) score = Math.min(score, 1);
  const label = ['Too short', 'Weak password', 'Okay password', 'Good password', 'Strong password'][score];
  const hint = p.length < 8 ? 'Use at least 8 letters and numbers'
    : !/\d/.test(p) || !/[a-z]/i.test(p) ? 'Mix letters and numbers'
    : !/[^a-z0-9]/i.test(p) ? 'Add a symbol to make it strong'
    : p.length < 12 ? 'A longer one is even safer' : 'Nice and safe';
  return { score, label, hint };
}
export const passwordProblem = (pw) => (String(pw ?? '').length < 8 ? 'Use at least 8 letters and numbers' : !/\d/.test(pw) || !/[a-z]/i.test(pw) ? 'Mix letters and numbers' : null);

/** Only send people to pages inside the dashboard after sign in. */
export const safeNext = (v, fallback = '/dashboard') => (typeof v === 'string' && v.startsWith('/dashboard') && !v.startsWith('//') ? v : fallback);
