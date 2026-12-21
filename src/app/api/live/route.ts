import { NextResponse } from 'next/server';
import { getLiveSnapshot } from '@/lib/data';

/** The live room for one branch. The map asks for it every 20 seconds. */
export async function GET(req: Request) {
  const branch = new URL(req.url).searchParams.get('branch') ?? undefined;
  try {
    const live = await getLiveSnapshot(branch && /^[a-z0-9-]{2,40}$/.test(branch) ? branch : undefined);
    return NextResponse.json(live, { headers: { 'cache-control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Live tables are not available right now' }, { status: 503 });
  }
}
export const dynamic = 'force-dynamic';
