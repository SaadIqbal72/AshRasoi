import { Info, LockKey } from '@phosphor-icons/react/dist/ssr';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';

export function NoAccess({ who, title, boss }) {
  return (
    <>
      <TopBar title={title} sub="Menu and stock" who={who} newOrder={false} />
      <div className="px-5 pt-5 lg:px-6">
        <div className="max-w-xl rounded-[12px] bg-white p-6 ring-1 ring-[#e6e6e9]">
          <LockKey weight="fill" className="size-8 text-[var(--color-base)]" aria-hidden />
          <h2 className="mt-3 font-display text-2xl text-[var(--color-base)]">{boss ? 'Owners and managers only' : 'For the kitchen and managers'}</h2>
          <p className="mt-1 text-sm text-[#5f5f66]">{boss ? 'Buying stock and paying suppliers is kept for owners and managers.' : 'Stock and recipes are kept by owners, managers and chefs. Ask your manager if something is missing.'}</p>
        </div>
      </div>
    </>
  );
}

export function SampleNote() {
  return <p className="flex items-center gap-2 rounded-[8px] bg-white px-4 py-2.5 text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]"><Info className="size-4" aria-hidden />Sample mode: made-up stock. Changes are saved once the database is connected.</p>;
}
