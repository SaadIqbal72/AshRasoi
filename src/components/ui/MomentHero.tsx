import Image from 'next/image';
import type { ReactNode } from 'react';

/** Full-screen photo moment with text on the left and a receipt card on the right. */
export function MomentHero({ image, imageMobile, children, card }: { image: string; imageMobile?: string; children: ReactNode; card: ReactNode }) {
  return (
    <section className="relative isolate min-h-dvh overflow-hidden bg-base">
      <Image src={image} alt="" fill priority sizes="100vw" className={`-z-10 object-cover object-right ${imageMobile ? 'hidden lg:block' : ''}`} />
      {imageMobile ? <Image src={imageMobile} alt="" fill priority sizes="100vw" className="-z-10 object-cover lg:hidden" /> : null}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,var(--color-base)_0%,rgb(74_10_16/.82)_38%,rgb(74_10_16/.35)_70%,rgb(74_10_16/.2)_100%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(74_10_16/.6)_0%,transparent_22%,transparent_78%,var(--color-base)_100%)]" />
      <div className="site-container grid min-h-dvh items-center gap-10 pb-16 pt-28 lg:grid-cols-[1fr_440px] lg:gap-20 lg:pb-20">
        <div className="max-w-md">{children}</div>
        <div className="pb-2">{card}</div>
      </div>
    </section>
  );
}
