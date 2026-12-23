import { Info, LockKey } from '@phosphor-icons/react/dist/ssr';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';

export function NoAccess({ who, title }) {
  return (
    <>
      <TopBar title={title} sub="Money and reports" who={who} newOrder={false} />
      <div className="px-5 pt-5 lg:px-6">
        <div className="max-w-xl rounded-[12px] bg-white p-6 ring-1 ring-[#e6e6e9]">
          <LockKey weight="fill" className="size-8 text-[var(--color-base)]" aria-hidden />
          <h2 className="mt-3 font-display text-2xl text-[var(--color-base)]">Owners and managers only</h2>
          <p className="mt-1 text-sm text-[#5f5f66]">Sales, costs and pay are kept for owners and managers. Ask your manager if you need a number.</p>
        </div>
      </div>
    </>
  );
}

export function SampleNote() {
  return <p className="flex items-center gap-2 rounded-[8px] bg-white px-4 py-2.5 text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]"><Info className="size-4" aria-hidden />Sample mode: these numbers are made up.</p>;
}

/** Shown in a card when there is nothing to draw yet. */
export function Nothing({ children }) {
  return <p className="grid min-h-32 place-items-center rounded-[10px] bg-[#f8f8f9] px-4 py-8 text-center text-sm text-[#5f5f66]">{children}</p>;
}
