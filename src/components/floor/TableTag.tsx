import { Check, Clock } from '@phosphor-icons/react';
import type { DiningTable } from '@/types/domain';

type Props = { table: DiningTable; selected: boolean; compact: boolean; onSelect: (n: number) => void };

/** The label that floats above a table on the 3D map. Positioned by FloorMap3D. */
export function TableTag({ table: t, selected, compact, onSelect }: Props) {
  const pickable = t.status === 'free' || t.status === 'soon';
  const label =
    t.status === 'free' ? `Table ${t.number}, free, ${t.seats} seats`
    : t.status === 'soon' ? `Table ${t.number}, free in ${t.freeInMinutes} minutes`
    : t.status === 'reserved' ? `Table ${t.number}, reserved for ${t.reservedFor}`
    : `Table ${t.number}, guests seated`;

  const pointer = (c: string) => <span aria-hidden className={`mx-auto -mt-px block size-0 border-x-[7px] border-t-[8px] border-x-transparent ${c}`} />;
  let body;
  if (selected) {
    body = <><span className={`flex items-center gap-1.5 rounded-full border-2 border-gold bg-cream font-semibold text-[var(--color-base)] shadow-lg ${compact ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'}`}><Check weight="fill" className="size-4" />Table {t.number}</span>{pointer('border-t-gold')}</>;
  } else if (t.status === 'free') {
    body = <><span className={`block rounded-full border border-gold-light bg-gold font-semibold text-ink shadow-md ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-3 py-1 text-[13px]'}`}>{t.number} Free</span>{pointer('border-t-gold')}</>;
  } else if (t.status === 'soon') {
    body = <><span className={`flex items-center gap-1 rounded-full border border-gold bg-night font-semibold text-gold-light shadow-md ${compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-[12px]'}`}><Clock className="size-3.5" />{t.freeInMinutes} min</span>{pointer('border-t-night')}</>;
  } else if (t.status === 'reserved') {
    body = <><span className={`block rounded-[3px] bg-cream p-1 shadow-lg`}><span className={`block rounded-[2px] border border-gold text-center ${compact ? 'px-2 py-0.5' : 'px-3 py-1'}`}>
      <span className={`block font-display italic leading-tight text-[var(--color-base)] ${compact ? 'text-sm' : 'text-[1.1rem]'}`}>Reserved</span>
      <span className="block whitespace-nowrap text-[10px] text-sub">Table {t.number}{compact ? '' : `, ${t.reservedFor}`}</span></span></span>{pointer('border-t-cream')}</>;
  } else {
    body = <span className={`grid place-items-center rounded-full border border-line bg-night font-bold text-blush ${compact ? 'size-[18px] text-[9px]' : 'size-6 text-[11px]'}`}>{t.number}</span>;
  }

  return (
    <button type="button" aria-label={label} aria-pressed={pickable ? selected : undefined} disabled={!pickable && t.status !== 'reserved'}
      onClick={() => onSelect(t.number)}
      className={`block whitespace-nowrap ${pickable || t.status === 'reserved' ? 'cursor-pointer' : 'cursor-default'} focus-visible:outline-offset-2`}>
      {body}
    </button>
  );
}
