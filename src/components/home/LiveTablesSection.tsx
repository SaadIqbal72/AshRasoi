import { LiveDot } from '@/components/ui/LiveDot';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { LiveFloorMap } from '@/components/floor/LiveFloorMap';
import type { LiveSnapshot } from '@/types/domain';

export function LiveTablesSection({ live }: { live: LiveSnapshot }) {
  const stats = [
    [String(live.guestsInside), 'guests inside'],
    [String(live.tablesFree), 'tables free'],
    live.nextTableInMinutes ? [`${live.nextTableInMinutes} min`, 'next table opens'] : [String(live.tables.filter((t) => t.status === 'reserved').length), 'tables reserved'],
  ];
  return (
    <section id="live-tables" aria-labelledby="live-title" className="scroll-mt-20 bg-base pb-20 pt-16 lg:pb-[7.5rem] lg:pt-28">
      <div className="site-container mb-8 flex flex-col gap-8 lg:mb-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.1em] text-cream"><LiveDot />Live now</p>
          <SectionHeading id="live-title" title="See the room" italic="before you arrive"
            text="This is our dining room right now. People show only where guests have scanned the table QR code. Gold tables are free." />
        </div>
        <dl className="flex divide-x divide-line">
          {stats.map(([v, l]) => (
            <div key={l} className="px-5 first:pl-0 last:pr-0 lg:px-8">
              <dd className="text-[2rem] font-semibold leading-none text-cream lg:text-[2.75rem]">{v}</dd>
              <dt className="mt-2 text-xs text-blush lg:text-sm">{l}</dt>
            </div>
          ))}
        </dl>
      </div>
      <LiveFloorMap live={live} />
      <p className="site-container mt-6 text-xs text-mute">Guests appear as simple figures. We never show names or bills.</p>
    </section>
  );
}
