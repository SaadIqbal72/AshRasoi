import { ForkKnife, House, Moped } from '@phosphor-icons/react/ssr';

/** A simple drawn street map with the rider between the kitchen and the guest. Real map tiles come later. */
export function RouteMap({ stage }: { stage: string }) {
  const riderAt = stage === 'on_the_way' ? { x: 41, y: 31 } : stage === 'delivered' ? { x: 50, y: 48 } : null;
  return (
    <div className="relative aspect-square overflow-hidden rounded-[4px] bg-[#3a070c]" role="img" aria-label="Map of the route from the kitchen to your address">
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" preserveAspectRatio="none" aria-hidden>
        <g transform="rotate(-12 50 50)" stroke="#5e151c" strokeWidth="2.2">
          {Array.from({ length: 14 }, (_, i) => <line key={`v${i}`} x1={-20 + i * 11} y1="-20" x2={-20 + i * 11} y2="120" />)}
          {Array.from({ length: 14 }, (_, i) => <line key={`h${i}`} x1="-20" y1={-20 + i * 11} x2="120" y2={-20 + i * 11} />)}
        </g>
        <rect x="56" y="10" width="20" height="18" fill="#264d34" opacity=".45" transform="rotate(-12 66 19)" />
        <line x1="-5" y1="74" x2="105" y2="52" stroke="#7c3237" strokeWidth="4" />
        <polyline points="17,77 28,64 40,32" fill="none" stroke="var(--color-gold)" strokeWidth="1.1" />
        <polyline points="40,32 52,28 51,47" fill="none" stroke="var(--color-cream)" strokeWidth=".9" strokeDasharray="1.6 1.4" />
      </svg>
      {[
        { x: 17, y: 77, label: 'Kitchen', icon: <ForkKnife className="size-3.5" /> },
        ...(riderAt ? [{ x: riderAt.x, y: riderAt.y, label: 'Rider', icon: <Moped className="size-3.5" /> }] : []),
        { x: 51, y: 47, label: 'You', icon: <House className="size-3.5" /> },
      ].map((p) => (
        <span key={p.label} style={{ left: `${p.x}%`, top: `${p.y}%` }} className="absolute inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full bg-gold-light px-2 py-1 text-[0.6875rem] font-semibold text-ink shadow-lg">
          {p.icon}{p.label}
        </span>
      ))}
    </div>
  );
}
