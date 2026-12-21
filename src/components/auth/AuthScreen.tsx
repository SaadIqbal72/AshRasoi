import Image from 'next/image';
import type { ReactNode } from 'react';
import { Logo } from '@/components/ui/Logo';
import { Receipt } from '@/components/ui/Receipt';
import { ReceiptHead } from '@/components/ui/ReceiptHead';

export function AuthScreen({ image, imageMobile, title, italic, text, children }: { image: string; imageMobile: string; title: string; italic: string; text: string; children: ReactNode }) {
  const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' });
  return (
    <div className="relative isolate min-h-dvh overflow-hidden bg-base">
      <Image src={image} alt="" fill priority sizes="100vw" className="-z-10 hidden object-cover lg:block" />
      <Image src={imageMobile} alt="" fill priority sizes="100vw" className="-z-10 object-cover object-top lg:hidden" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(74_10_16/.35)_0%,transparent_30%,rgb(74_10_16/.55)_70%,var(--color-base)_100%)]" />
      <div className="site-container flex min-h-dvh flex-col pb-10 pt-6 lg:pb-16">
        <Logo name="Ash Rasoi" />
        <div className="mt-8 flex flex-1 flex-col-reverse gap-10 lg:mt-0 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-md">
            <p className="font-display text-[2.5rem] leading-[1.05] text-cream lg:text-[4rem]">{title}<span className="block italic text-gold-light">{italic}</span></p>
            <p className="mt-4 text-blush">{text}</p>
          </div>
          <div className="w-full lg:mb-auto lg:mt-10 lg:w-[400px]">
            <Receipt><ReceiptHead left="Ash Rasoi, Gulberg" right={time} />{children}</Receipt>
          </div>
        </div>
      </div>
    </div>
  );
}
