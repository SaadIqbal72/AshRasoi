import { Fire, Moped } from '@phosphor-icons/react/ssr';

export function InfoStrip({ tablesFree }: { tablesFree: number }) {
  const items = [
    { icon: <span className="grid size-10 place-items-center rounded-full border border-gold"><span className="size-3 rounded-full bg-live" /></span>, title: `${tablesFree} tables free now`, text: 'Pick yours on the live map.' },
    { icon: <Fire className="size-[30px] text-gold" />, title: 'Cooked on charcoal', text: 'Every karahi is made when you order it.' },
    { icon: <Moped className="size-[30px] text-gold" />, title: 'At your door in 40 min', text: 'Hot delivery across Gulberg and DHA.' },
  ];
  return (
    <section aria-label="Why Ash Rasoi" className="border-t border-line bg-base">
      <ul className="site-container grid divide-y divide-line lg:grid-cols-3 lg:divide-x lg:divide-y-0">
        {items.map((x) => (
          <li key={x.title} className="flex items-center gap-5 py-5 lg:px-8 lg:py-8 lg:first:pl-0">
            <span className="grid size-10 shrink-0 place-items-center">{x.icon}</span>
            <span><span className="block text-[1rem] font-semibold text-cream">{x.title}</span><span className="block text-sm text-blush">{x.text}</span></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
