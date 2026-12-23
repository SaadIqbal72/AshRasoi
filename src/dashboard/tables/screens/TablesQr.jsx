import Link from 'next/link';
import { ArrowSquareOut, Info, Stack, Armchair, Users, WifiHigh } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { barGhost } from '@/dashboard/ai/components/bits';
import { card } from '@/dashboard/stock/lib/styles';
import { qrSite, qrSvg, tableUrl } from '@/global/lib/qr';
import { PrintQrButton } from '../components/QrTools';
import { getTableQr } from '../lib/data';

/**
 * Every table's QR code, floor by floor, for testing on a phone and for printing.
 * The page checks access first. Codes point at this computer's Wi-Fi address while running locally.
 */
export async function TablesQrScreen({ ctx, sp }) {
  const d = await getTableQr(ctx.branch.branchId);
  const { site, others } = await qrSite(sp.ip);
  const floors = await Promise.all(d.floors.map(async (f) => ({
    ...f,
    tables: await Promise.all(f.tables.map(async (t) => ({ ...t, url: tableUrl(site, t.token), svg: await qrSvg(tableUrl(site, t.token)) }))),
  })));
  const all = floors.flatMap((f) => f.tables);
  const seats = all.reduce((s, t) => s + t.seats, 0);
  const floorParam = String(sp.floor ?? '');
  const shown = floors.filter((f) => !floorParam || String(f.id ?? 'none') === floorParam);
  const href = (patch) => {
    const p = new URLSearchParams({ ...(sp.ip ? { ip: sp.ip } : {}), ...(floorParam ? { floor: floorParam } : {}), ...patch });
    [...p.entries()].forEach(([k, v]) => { if (!v) p.delete(k); });
    return `/dashboard/tables${p.size ? `?${p}` : ''}`;
  };
  const chip = (on) => `inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium ${on ? 'bg-[var(--color-base)] text-cream' : 'bg-white text-[#3a3a3e] ring-1 ring-[#e6e6e9] hover:bg-[#f5f5f6]'}`;

  return (
    <>
      <TopBar title="Tables and QR" sub={`${d.branch} · ${all.length} tables on ${floors.length} ${floors.length === 1 ? 'floor' : 'floors'} · for testing and printing`} who={ctx.who} newOrder={false}>
        <Link href="/table-qr" className={barGhost}><ArrowSquareOut className="size-4" aria-hidden /><span className="hidden md:inline">One table test page</span></Link>
        <PrintQrButton />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <p className="flex items-center gap-2 rounded-[8px] bg-white px-4 py-2.5 text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]"><Info className="size-4" aria-hidden />Sample mode: these are the test codes (test-table-1, test-table-2 ...).</p> : null}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi dark icon={Armchair} label="Tables" value={all.length} sub={`${all.filter((t) => !t.active).length || 'None'} switched off`} />
          <Kpi icon={Stack} label="Floors" value={floors.length} sub={floors.map((f) => f.name).join(', ')} />
          <Kpi icon={Users} label="Seats" value={seats} sub="Across every table" />
          <Kpi icon={WifiHigh} label="Codes open" value={site.replace(/^https?:\/\//, '')} sub={others.length ? 'Phone on the same Wi-Fi as this computer' : 'This address'} />
        </div>

        <section className={`${card} flex flex-wrap items-center gap-3 p-4`} aria-label="Pick a floor">
          <Link href={href({ floor: '' })} className={chip(!floorParam)}>All floors</Link>
          {floors.map((f) => <Link key={f.id ?? 'none'} href={href({ floor: String(f.id ?? 'none') })} className={chip(floorParam === String(f.id ?? 'none'))}>{f.name} <span className="opacity-70">{f.tables.length}</span></Link>)}
          {others.length ? <span className="ml-auto text-xs text-[#5f5f66]">Phone does not open it? Try {others.map((a) => <Link key={a} href={href({ ip: a })} className="ml-1.5 font-semibold text-[#b82118] underline">{a}</Link>)}</span> : null}
        </section>

        <div className="print-qr space-y-6">
          {shown.map((f) => (
            <section key={f.id ?? 'none'} aria-labelledby={`floor-${f.id ?? 'none'}`} className={`${card} p-5 print:break-after-page print:ring-0`}>
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#f0f0f2] pb-3">
                <h2 id={`floor-${f.id ?? 'none'}`} className="font-display text-2xl text-[var(--color-base)]">{f.name}</h2>
                <p className="text-sm text-[#5f5f66]">{[f.description, `${f.tables.length} tables`, `${f.tables.reduce((s, t) => s + t.seats, 0)} seats`].filter(Boolean).join(' · ')}</p>
              </div>
              {f.tables.length ? (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 print:grid-cols-4">
                  {f.tables.map((t) => (
                    <li key={t.number} className={`flex flex-col items-center rounded-[12px] bg-[#fcf4ea] p-4 text-center ring-1 ring-[#eadccb] print:break-inside-avoid ${t.active ? '' : 'opacity-50'}`}>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8a6a12]">Ash Rasoi · {d.branch}</p>
                      <p className="mt-1 font-display text-2xl text-[#24060a]">Table {t.number}</p>
                      <div role="img" aria-label={`QR code for table ${t.number}`} className="mt-3 w-full max-w-[150px] [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: t.svg }} />
                      <p className="mt-3 text-xs text-[#5f5f66]">{t.seats} seats · {t.area}{t.active ? '' : ' · off'}</p>
                      <a href={`/t/${t.token}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#b82118] hover:underline print:hidden">Open<ArrowSquareOut className="size-3.5" aria-hidden /></a>
                    </li>
                  ))}
                </ul>
              ) : <p className="py-6 text-center text-sm text-[#8e8e95]">No tables on this floor yet.</p>}
            </section>
          ))}
        </div>
        <p className="text-xs text-[#8e8e95] print:hidden">Each code holds the table&apos;s secret link. Keep printed codes on the tables and do not share them online.</p>
      </div>
    </>
  );
}
