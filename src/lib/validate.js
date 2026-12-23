/** Small checks shared by the forms. Messages say what to fix. */
export const cleanPhone = (v) => v.replace(/[^0-9+]/g, '');
export function phoneError(v) {
  const d = cleanPhone(v).replace(/^\+92/, '0');
  if (!d) return 'Add your phone number so we can reach you.';
  if (!/^0\d{9,10}$/.test(d)) return 'This number is too short. Use 11 digits, like 0300 555 0164.';
  return null;
}
export const nameError = (v) => (v.trim().length < 2 ? 'Add your name.' : null);
export const emailError = (v) => (v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'This email looks wrong. Check it and try again.' : null);
export const formatPhone = (v) => {
  const d = cleanPhone(v).replace(/^\+92/, '0');
  return d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : v.trim();
};
