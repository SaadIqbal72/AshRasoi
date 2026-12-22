/** Number card on top of a page. The first one is dark maroon, like Figma's dark card. */
export function Kpi({ icon: Icon, label, value, sub, dark, bars = [4, 6, 5, 8, 7, 10] }) {
  return (
    <div className={`rounded-[12px] p-4 ${dark ? 'bg-[var(--color-base)] text-cream' : 'bg-white ring-1 ring-[#e6e6e9]'}`}>
      <div className="flex items-start justify-between">
        <span className={`grid size-10 place-items-center rounded-[10px] ${dark ? 'bg-cream text-[var(--color-base)]' : 'bg-[#fbf3e1] text-[#8a6a12]'}`}><Icon weight="fill" className="size-5" aria-hidden /></span>
        <span aria-hidden className="flex h-6 items-end gap-0.5">{bars.map((h, i) => <span key={i} className={`w-1 rounded-sm ${dark ? 'bg-gold' : 'bg-gold/70'}`} style={{ height: h * 2.2 }} />)}</span>
      </div>
      <p className={`mt-4 text-sm ${dark ? 'text-blush' : 'text-[#5f5f66]'}`}>{label}</p>
      <p className="font-display text-[1.875rem] leading-tight">{value}</p>
      {sub ? <p className={`mt-0.5 text-xs ${dark ? 'text-blush' : 'text-[#8e8e95]'}`}>{sub}</p> : null}
    </div>
  );
}
