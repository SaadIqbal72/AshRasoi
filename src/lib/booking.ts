/** Booking times and helpers shared by the live tables pages. */
export const TIMES = ['8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM', '10:00 PM', '10:30 PM'];
/** Sample: 9:30 PM is fully booked tonight, to show the "full" page. Supabase works this out from bookings. */
export const FULL_TIMES = process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase' ? [] : ['9:30 PM'];
export const shortTime = (t: string) => t.replace(/\s?(AM|PM)$/i, '');

export function tonightText(d = new Date()) {
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' });
}

export function tableFeatures(area: string, floorLevel: number) {
  const f: string[] = [];
  if (/booth|sofa|lounge/i.test(area)) f.push('Sofa seats');
  if (/terrace|deck|window/i.test(area)) f.push('Open air');
  if (/private|booth|window/i.test(area)) f.push('Quiet side');
  f.push(floorLevel === 0 ? 'Step free' : 'Lift, step free');
  return f.slice(0, 3);
}
