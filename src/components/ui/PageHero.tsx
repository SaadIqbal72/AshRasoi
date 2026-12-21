import Image from 'next/image';
import type { ReactNode } from 'react';

/** Photo hero for content pages. The text sits on the left, the photo fades into maroon at the bottom. */
export function PageHero({ image, imageMobile, title, italic, children, height = 'h-[640px] lg:h-[720px]' }: { image: string; imageMobile?: string; title: string; italic: string; children?: ReactNode; height?: string }) {
  return (
    <section className={`relative isolate flex items-end overflow-hidden ${height}`}>
      <Image src={image} alt="" fill priority sizes="100vw" className={`-z-10 object-cover ${imageMobile ? 'hidden md:block' : ''}`} />
      {imageMobile ? <Image src={imageMobile} alt="" fill priority sizes="100vw" className="-z-10 object-cover md:hidden" /> : null}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(74_10_16/.55)_0%,rgb(74_10_16/.25)_30%,rgb(74_10_16/.75)_70%,var(--color-base)_100%)]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(42_5_9/.7)_0%,transparent_60%)]" />
      <div className="site-container pb-14 lg:pb-20">
        <div className="max-w-xl">
          <h1 className="font-display text-[2.75rem] leading-[1.05] text-cream lg:text-[4.5rem]">{title}<span className="block italic text-gold-light">{italic}</span></h1>
          {children}
        </div>
      </div>
    </section>
  );
}
