'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from '@/global/components/icons';

const DURATION = 6000;

export function HeroCarousel({ slides }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const timer = useRef(null);
  const go = useCallback((i) => setIndex((i + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  useEffect(() => {
    if (paused || reduced) return;
    timer.current = setTimeout(() => go(index + 1), DURATION);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [index, paused, reduced, go]);

  const s = slides[index];
  return (
    <section
      aria-roledescription="carousel" aria-label="Featured"
      className="relative overflow-hidden bg-base pt-[4.5rem] lg:h-[940px] lg:pt-0"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)} onBlurCapture={() => setPaused(false)}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(index + 1); if (e.key === 'ArrowLeft') go(index - 1); }}
    >
      {/* desktop photos, stacked and cross faded */}
      {slides.map((x, i) => (
        <div key={x.id} aria-hidden className={`absolute inset-0 hidden transition-opacity duration-700 lg:block ${i === index ? 'opacity-100' : 'opacity-0'}`}>
          <Image src={x.image} alt="" fill priority={i === 0} sizes="100vw" className="object-cover object-right" />
        </div>
      ))}

      <div className="site-container relative flex flex-col lg:h-full">
        <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}: ${s.tab}`}
          className="flex flex-1 flex-col justify-center pt-6 animate-[heroIn_.6s_ease-out] lg:pt-24">
          <p className="eyebrow">{s.eyebrow}</p>
          <h1 className="mt-4 font-display text-[2.75rem] leading-[1.05] text-cream md:text-6xl lg:mt-6 lg:text-[6rem] lg:leading-[1]">
            {s.title}<span className="block italic text-gold-light">{s.titleItalic}</span>
          </h1>
          <p className="mt-5 max-w-[500px] text-[1rem] leading-7 text-blush lg:mt-7 lg:text-lg lg:leading-8">{s.text}</p>

          <div className="relative -mx-5 mt-6 h-[400px] lg:hidden">
            <Image src={s.imageMobile} alt={s.tab} fill sizes="100vw" className="object-cover" />
          </div>

          <div className="mt-6 flex flex-col gap-3 lg:mt-9 lg:flex-row lg:items-center lg:gap-8">
            <Link href={s.primary.href} className="btn btn-gold">{s.primary.label}</Link>
            {/* the second link can be switched off on Dashboard > Website by clearing its words */}
            {s.secondary?.label ? (
              <Link href={s.secondary.href} className="link-caps justify-center py-3 text-cream lg:py-0">
                {s.secondary.label}
                {s.secondary.live
                  ? <span className="grid size-8 place-items-center rounded-full border border-cream/70"><span className="size-2.5 rounded-full bg-live" /></span>
                  : <ArrowUpRight className="size-4" />}
              </Link>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-6 py-6 lg:gap-14 lg:pb-9">
          <ol className="flex flex-1 gap-2 lg:gap-5">
            {slides.map((x, i) => (
              <li key={x.id} className="flex-1">
                <button type="button" onClick={() => go(i)} aria-label={`Show slide ${i + 1}: ${x.tab}`} aria-current={i === index}
                  className="group block w-full text-left max-lg:-my-3 max-lg:py-3">{/* a 27 px touch area on phones around the 3 px bar */}
                  <span className="block h-[3px] w-full overflow-hidden bg-line">
                    <span key={i === index ? `${index}-${paused}` : 'off'}
                      className={`block h-full bg-gold ${i === index ? (paused || reduced ? 'w-full' : 'w-0 animate-[fill_linear_forwards]') : 'w-0'}`}
                      style={i === index && !paused && !reduced ? { animationDuration: `${DURATION}ms` } : undefined} />
                  </span>
                  <span className={`mt-3 hidden text-sm lg:block ${i === index ? 'font-semibold text-cream' : 'text-blush group-hover:text-cream'}`}>{x.tab}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="flex gap-2">
            <button type="button" aria-label="Previous slide" onClick={() => go(index - 1)} className="grid size-12 place-items-center rounded-[2px] border border-mute hover:border-gold"><ArrowLeft className="size-5" /></button>
            <button type="button" aria-label="Next slide" onClick={() => go(index + 1)} className="grid size-12 place-items-center rounded-[2px] border border-mute hover:border-gold"><ArrowRight className="size-5" /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
