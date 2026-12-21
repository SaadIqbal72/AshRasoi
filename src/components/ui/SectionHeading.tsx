import type { ReactNode } from 'react';

type Props = { title: string; italic: string; text?: ReactNode; center?: boolean; size?: 'xl' | 'lg'; id?: string; as?: 'h1' | 'h2' };

/** Serif heading with an italic gold second line, as in the design. */
export function SectionHeading({ title, italic, text, center, size = 'lg', id, as: H = 'h2' }: Props) {
  const big = size === 'xl';
  return (
    <div className={center ? 'mx-auto max-w-2xl text-center' : 'max-w-xl'}>
      <H id={id} className={`font-display ${big ? 'text-[2.75rem] leading-[1.05] md:text-[4rem]' : 'text-[2.125rem] leading-[1.1] md:text-[3rem]'} text-cream`}>
        {title}
        <span className="block italic text-gold-light">{italic}</span>
      </H>
      {text ? <p className="mt-5 text-[1rem] leading-7 text-blush md:text-lg md:leading-8">{text}</p> : null}
    </div>
  );
}
