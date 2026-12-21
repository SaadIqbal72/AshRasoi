/** Small checks shared by the forms. Messages say what to fix. */
export const cleanPhone = (v: string) => v.replace(/[^0-9+]/g, '');
export function phoneError(v: string) {
  const d = cleanPhone(v).replace(/^\+92/, '0');
  if (!d) return 'Add your phone number so we can reach you.';
  if (!/^0\d{9,10}$/.test(d)) return 'This number is too short. Use 11 digits, like 0300 555 0164.';
  return null;
}
export const nameError = (v: string) => (v.trim().length < 2 ? 'Add your name.' : null);
export const emailError = (v: string) => (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'This email looks wrong. Check it and try again.' : null);
export const formatPhone = (v: string) => {
  const d = cleanPhone(v).replace(/^\+92/, '0');
  return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : v.trim();
};
