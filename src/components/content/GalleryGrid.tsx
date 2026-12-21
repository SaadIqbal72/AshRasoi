'use client';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { CaretLeft, CaretRight, X } from '@phosphor-icons/react';

export type Photo = { src: string; alt: string; tag: 'Food' | 'Rooms' | 'Events' | 'Kitchen'; ratio: number };
const TAGS = ['Everything', 'Food', 'Rooms', 'Events', 'Kitchen'] as const;

export function GalleryGrid({ photos }: { photos: Photo[] }) {
  const [tag, setTag] = useState<(typeof TAGS)[number]>('Everything');
  const [open, setOpen] = useState<number | null>(null);
  const list = tag === 'Everything' ? photos : photos.filter((p) => p.tag === tag);
  const cols = [0, 1, 2].map((c) => list.filter((_, i) => i % 3 === c));

  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((o) => (o === null ? o : (o + 1) % list.length));
      if (e.key === 'ArrowLeft') setOpen((o) => (o === null ? o : (o - 1 + list.length) % list.length));
    };
    window.addEventListener('keydown', k); document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, list.length]);

  const card = (p: Photo) => {
    const i = list.indexOf(p);
    return (
      <figure key={p.src + p.alt}>
        <button type="button" onClick={() => setOpen(i)} className="group block w-full overflow-hidden rounded-[4px]" aria-label={`Open photo: ${p.alt}`}>
          <Image src={p.src} alt={p.alt} width={400} height={Math.round(400 / p.ratio)} sizes="(min-width:1024px) 384px, (min-width:640px) 33vw, 100vw" className="w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" style={{ aspectRatio: p.ratio }} />
        </button>
        <figcaption className="mt-2 text-xs text-blush">{p.alt}</figcaption>
      </figure>
    );
  };

  return (
    <>
      <div role="radiogroup" aria-label="Show" className="flex flex-wrap justify-center gap-2">
        {TAGS.map((t) => <button key={t} type="button" role="radio" aria-checked={tag === t} onClick={() => setTag(t)} className="chip">{t}</button>)}
      </div>
      <div className="mt-10 grid gap-5 sm:grid-cols-3 sm:items-start lg:gap-6">
        {cols.map((c, k) => <div key={k} className="space-y-5 lg:space-y-6">{c.map(card)}</div>)}
      </div>
      {open !== null && list[open] ? (
        <div role="dialog" aria-modal="true" aria-label={list[open].alt} className="fixed inset-0 z-[70] grid place-items-center bg-night/95 p-4">
          <button type="button" onClick={() => setOpen(null)} aria-label="Close" className="absolute right-4 top-4 grid size-11 place-items-center rounded-full border border-line text-cream"><X className="size-5" /></button>
          <button type="button" onClick={() => setOpen((open - 1 + list.length) % list.length)} aria-label="Previous photo" className="absolute left-4 grid size-11 place-items-center rounded-full border border-line text-cream"><CaretLeft className="size-5" /></button>
          <figure className="max-h-full max-w-5xl">
            <Image src={list[open].src} alt={list[open].alt} width={1200} height={Math.round(1200 / list[open].ratio)} className="max-h-[80vh] w-auto rounded-[4px] object-contain" />
            <figcaption className="mt-3 text-center text-sm text-blush">{list[open].alt}</figcaption>
          </figure>
          <button type="button" onClick={() => setOpen((open + 1) % list.length)} aria-label="Next photo" className="absolute right-4 grid size-11 place-items-center rounded-full border border-line text-cream"><CaretRight className="size-5" /></button>
        </div>
      ) : null}
    </>
  );
}
