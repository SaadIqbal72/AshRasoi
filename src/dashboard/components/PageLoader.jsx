import { MonogramLoader } from '@/global/components/Loader';

/**
 * Shown inside the staff shell while the next screen loads (each route group's loading.jsx).
 * The menu stays; the header is a placeholder of the same size, so nothing jumps when the page arrives.
 */
export function PageLoader() {
  return (
    <>
      <div className="dash-progress" aria-hidden />
      <div data-topbar className="sticky top-0 z-20 bg-[#f5f5f6] px-1.5 pt-1.5 lg:pl-0">
        <div aria-hidden className="flex min-h-[5rem] items-center gap-3 rounded-[12px] bg-[#4A0A10] py-3 pl-16 pr-4 lg:px-5">
          <div className="flex-1 space-y-2">
            <span className="dash-shimmer block h-6 w-52 rounded-[6px]" />
            <span className="dash-shimmer block h-3.5 w-36 rounded-[6px]" />
          </div>
          <span className="dash-shimmer hidden h-10 w-28 rounded-[8px] sm:block" />
          <span className="dash-shimmer size-11 rounded-full" />
        </div>
      </div>
      <div className="grid min-h-[calc(100dvh-7rem)] place-items-center py-10">
        <MonogramLoader tone="light" title="Opening" label="Loading the page" size={64} />
      </div>
    </>
  );
}
