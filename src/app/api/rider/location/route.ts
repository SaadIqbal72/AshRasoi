import { NextResponse } from 'next/server';
import { getGuest } from '@/lib/auth/session';
import { riderMove } from '@/lib/data/tracking';

/** The rider's phone sends its GPS position here every few seconds while delivering. */
export async function POST(req: Request) {
  const guest = await getGuest();
  if (!guest) return NextResponse.json({ error: 'Sign in as a rider' }, { status: 401 });
  let b: { order?: string; lat?: number; lng?: number; heading?: number | null; speed?: number | null; accuracy?: number | null };
  try { b = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  const lat = Number(b.lat), lng = Number(b.lng);
  if (!b.order || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return NextResponse.json({ error: 'Bad position' }, { status: 400 });
  const num = (v: unknown, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : undefined);
  try {
    await riderMove(String(b.order).replace(/-/g, ' ').toUpperCase(), guest.email, { lat, lng, heading: num(b.heading, 360), speed: num(b.speed, 100), accuracy: num(b.accuracy, 10000) });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Could not save' }, { status: 403 });
  }
}
