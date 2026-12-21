import { NextResponse } from 'next/server';
import { getRiderView } from '@/lib/data/tracking';
import { orderFromSlug } from '@/lib/ids';

/** Where is the rider? The tracking map asks every 5 seconds. Needs the last 4 phone digits. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const p = new URL(req.url).searchParams.get('p') ?? '';
  if (!/^\d{4}$/.test(p)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const view = await getRiderView(orderFromSlug((await params).id), p).catch(() => null);
  if (!view) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(view, { headers: { 'cache-control': 'no-store' } });
}
export const dynamic = 'force-dynamic';
