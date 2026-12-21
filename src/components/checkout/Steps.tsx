import { Check } from '@phosphor-icons/react/ssr';

/** Your order → Checkout → Done. */
export function Steps({ at }: { at: 1 | 2 | 3 }) {
  const items = ['Your order', 'Checkout', 'Done'];
  return (
    <ol className="flex items-center gap-3 text-xs">
      {items.map((s, i) => {
        const n = i + 1, done = n < at || at === 3, now = n === at;
        return (
          <li key={s} className="flex items-center gap-3">
            <span aria-current={now ? 'step' : undefined} className={`inline-flex items-center gap-2 ${now ? 'font-semibold text-cream' : done ? 'text-blush' : 'text-mute'}`}>
              <span className={`grid size-5 place-items-center rounded-full text-[0.625rem] font-bold ${done ? 'bg-gold text-ink' : now ? 'bg-gold text-ink' : 'border border-mute'}`}>{done && !now ? <Check weight="bold" className="size-3" /> : n}</span>{s}
            </span>
            {i < 2 ? <span aria-hidden className="h-px w-8 bg-line sm:w-14" /> : null}
          </li>
        );
      })}
    </ol>
  );
}
