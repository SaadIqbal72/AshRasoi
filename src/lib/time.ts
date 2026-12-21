/** "8:30 PM" + 15 -> "8:45 PM" */
export function addMinutes(time: string, add: number) {
  const m = time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return time;
  let mins = ((+m[1] % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + +m[2] + add;
  mins = ((mins % 1440) + 1440) % 1440;
  const h = Math.floor(mins / 60), mm = mins % 60;
  return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
}

