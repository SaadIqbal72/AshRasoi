import Link from 'next/link';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { lanAddresses } from '@/qr-ordering/lib/lan';
import { sampleToken } from '@/global/lib/table-data';
import { tables } from '@/global/lib/data/static';
import { FlameMark } from '@/global/components/Logo';

export const metadata = { title: 'Table QR codes for testing', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

/**
 * For testing on your own computer and phone. In the dashboard flow, staff will print these from Tables and QR.
 * Sample mode: every table has a test code. Supabase mode: paste a table's qr_token from the database.
 */
export default async function TableQr({ searchParams }) {
  const sp = await searchParams;
  const supa = process.env.NEXT_PUBLIC_DATA_SOURCE === 'supabase';
  const all = lanAddresses();
  const host = sp.ip && all.includes(sp.ip) ? sp.ip : all[0];
  // a phone cannot open "localhost" (that is the phone itself), so use this computer's Wi-Fi address instead
  const fixed = process.env.NEXT_PUBLIC_SITE_URL && !/localhost|127\.0\.0\.1/.test(process.env.NEXT_PUBLIC_SITE_URL) ? process.env.NEXT_PUBLIC_SITE_URL : null;
  // live (Vercel): use the address this page was opened on. On your computer: its Wi-Fi address.
  const h = await headers();
  const seen = h.get('x-forwarded-host') ?? h.get('host') ?? '';
  const live = seen && !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(seen) ? `${h.get('x-forwarded-proto') ?? 'https'}://${seen}` : null;
  const site = (fixed ?? live ?? (host ? `http://${host}:${process.env.PORT ?? 3000}` : 'http://localhost:3000')).replace(/\/$/, '');
  const n = Math.max(1, Math.min(50, Number(sp.table) || 7));
  const token = supa ? (sp.token ?? '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80) : sampleToken(n);
  const url = token ? `${site}/t/${token}` : '';
  const svg = url ? await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#24060a', light: '#fcf4ea' } }) : '';

  return (
    <div className="bg-fade-right min-h-dvh pt-header">
      <div className="site-container grid gap-10 py-12 lg:grid-cols-[380px_1fr] lg:items-start">
        <section className="receipt rounded-t-[4px] px-8 pb-10 pt-9 text-center">
          <FlameMark className="mx-auto size-10 text-base" />
          <p className="mt-2 font-display text-xl">Ash Rasoi</p>
          <h1 className="mt-6 font-display text-[2.25rem] leading-tight">Scan to order<br />from your table</h1>
          {svg ? <div role="img" aria-label={`QR code for table ${supa ? '' : n}`} className="mx-auto mt-7 w-[220px]" dangerouslySetInnerHTML={{ __html: svg }} /> : <p className="mx-auto mt-7 grid h-[220px] w-[220px] place-items-center border border-dashed border-edge px-6 text-sm text-sub">Paste a table code on the right to see its QR</p>}
          <p className="mt-6 text-xs text-sub">No app needed. Open your phone camera.</p>
        </section>
        <section className="max-w-xl">
          <h2 className="font-display text-[2rem]">Test the table flow</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-blush">
            <li>Connect your phone to the same Wi-Fi as this computer.</li>
            <li>Open the camera and scan the code.</li>
            <li>Order something. In sample mode the kitchen moves it along by itself: accepted after 20 seconds, cooking at 45 seconds, served at 3 minutes.</li>
          </ol>
          {supa ? (
            <form className="mt-8 space-y-3" action="/table-qr">
              <label className="block text-sm font-semibold" htmlFor="token">Table code (qr_token)</label>
              <input id="token" name="token" defaultValue={token} placeholder="049178ad5ced49139e2e1d7b39803e2f" className="h-12 w-full rounded-[2px] border border-line bg-rail px-4 text-sm outline-none focus:border-gold" />
              <button className="btn btn-gold">Show QR</button>
              <p className="text-xs text-mute">Get the codes in the Supabase SQL editor:</p>
              <pre className="overflow-x-auto rounded-[4px] border border-line bg-night p-3 text-xs text-gold-light">{`select t.number, t.qr_token from dining_tables t\njoin branches b on b.id = t.branch_id\nwhere b.slug = 'gulberg' order by t.number;`}</pre>
            </form>
          ) : (
            <div className="mt-8">
              <p className="text-sm font-semibold">Pick a table</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {tables.slice(0, 50).map((t) => <Link key={t.number} href={`/table-qr?table=${t.number}${sp.ip ? `&ip=${sp.ip}` : ''}`} className={`grid size-10 place-items-center rounded-[2px] border text-xs font-semibold ${t.number === n ? 'border-gold bg-gold text-ink' : 'border-line hover:border-gold'}`}>{t.number}</Link>)}
              </div>
            </div>
          )}
          {url ? <p className="mt-6 break-all text-xs text-mute">{url}</p> : null}
          {url ? <Link href={`/t/${token}`} className="link-caps mt-3">Open it on this computer</Link> : null}
          {!fixed && !live && all.length > 1 ? <p className="mt-4 text-xs text-mute">Phone does not open it? Try another address: {all.filter((a) => a !== host).map((a) => <Link key={a} href={`/table-qr?ip=${a}${supa ? `&token=${token}` : `&table=${n}`}`} className="mr-2 underline">{a}</Link>)}</p> : null}
        </section>
      </div>
    </div>
  );
}
