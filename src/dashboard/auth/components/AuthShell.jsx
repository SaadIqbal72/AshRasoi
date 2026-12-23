import Image from 'next/image';
import { Brand } from '@/dashboard/components/Brand';

/**
 * The evening restaurant behind every sign-in screen.
 * Desktop: big words bottom left, receipt on the right. Phone: logo on top, receipt below.
 */
export function AuthShell({ scene, phoneScene, title, text, children, top, wide }) {
  const lines = String(title ?? '').split('\n');
  return (
    <div className="relative min-h-dvh overflow-hidden bg-dash-maroon">
      <Image src={scene} alt="" fill priority placeholder="blur" sizes="100vw" className="hidden object-cover lg:block" />
      <Image src={phoneScene ?? scene} alt="" fill priority placeholder="blur" sizes="100vw" className="object-cover lg:hidden" />
      {/* keeps white text readable on any part of the picture */}
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-dash-maroon/85 via-dash-maroon/10 to-dash-maroon/40 lg:bg-gradient-to-r lg:from-dash-maroon/70 lg:via-transparent lg:to-transparent" />
      <div className={`relative mx-auto grid min-h-dvh max-w-[1440px] grid-cols-1 ${wide ? '' : 'lg:grid-cols-[minmax(0,1fr)_640px]'}`}>
        <div className={`flex flex-col px-6 pt-12 lg:px-16 lg:pb-14 ${wide ? 'pb-14' : 'lg:sticky lg:top-0 lg:h-dvh'}`}>
          <div className="flex items-center justify-between gap-4"><Brand />{top}</div>
          {wide ? children : (
            <div className="mt-auto hidden lg:block">
              <h2 className="text-[3.75rem] font-semibold leading-[4rem] tracking-[-0.025em] text-white">{lines.map((l, i) => <span key={i} className="block">{l}</span>)}</h2>
              {text ? <p className="mt-4 max-w-[440px] text-[1.125rem] leading-7 text-dash-blush">{text}</p> : null}
            </div>
          )}
        </div>
        {wide ? null : (
          <main id="main" className="flex min-w-0 justify-center px-4 pb-10 pt-8 lg:items-start lg:px-0 lg:pb-12 lg:pt-6">
            {children}
          </main>
        )}
      </div>
    </div>
  );
}
