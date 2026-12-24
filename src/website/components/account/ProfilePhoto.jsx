'use client';
import { useRef, useState, useTransition } from 'react';
import { Camera, Trash } from '@/global/components/icons';
import { removePhotoAction, savePhotoAction } from '@/website/actions/auth';

const initials = (n) => (n || 'Guest').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

/** Cuts the middle square out of a photo and scales it down, in the browser. */
async function square(file, size, type, quality) {
  const img = await createImageBitmap(file);
  const s = Math.min(img.width, img.height);
  const c = document.createElement('canvas'); c.width = c.height = size;
  c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
  return { canvas: c, blob: await new Promise((r) => c.toBlob(r, type, quality)) };
}

/**
 * The guest's photo. With no photo it shows their initials, like the staff avatars in the dashboard.
 * Clicking it picks a new photo; it is cut to a square and made small before it is sent.
 */
export function ProfilePhoto({ name, photo, size = 'lg' }) {
  const [url, setUrl] = useState(photo ?? null);
  const [msg, setMsg] = useState(null);
  const [pending, start] = useTransition();
  const input = useRef(null);
  const big = size === 'lg';

  const choose = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMsg('Choose a photo (JPG, PNG or WebP).'); return; }
    if (file.size > 15 * 1024 * 1024) { setMsg('That photo is over 15 MB. Try a smaller one.'); return; }
    setMsg(null);
    try {
      const { blob } = await square(file, 256, 'image/webp', 0.85);
      let thumb = '';
      for (const [px, q] of [[96, 0.8], [80, 0.7], [64, 0.6]]) { const { canvas } = await square(file, px, 'image/webp', q); thumb = canvas.toDataURL('image/webp', q); if (thumb.length < 3800) break; }
      const preview = URL.createObjectURL(blob);
      const before = url;
      setUrl(preview);
      start(async () => {
        const f = new FormData();
        f.set('photo', new File([blob], 'photo.webp', { type: 'image/webp' }));
        f.set('thumb', thumb);
        const r = await savePhotoAction(f);
        if (r.message) { setMsg(r.message); setUrl(before); } else setMsg('Photo saved.');
      });
    } catch { setMsg('That photo could not be read. Try another one.'); }
  };
  const remove = () => start(async () => { const r = await removePhotoAction(); if (r.message) setMsg(r.message); else { setUrl(null); setMsg('Photo removed.'); } });

  return (
    <div className="flex flex-col items-center gap-3 sm:items-start">
      <div className="relative">
        <button type="button" onClick={() => input.current?.click()} disabled={pending} aria-label={url ? 'Change your photo' : 'Add a photo'}
          className={`group relative grid place-items-center overflow-hidden rounded-full ring-2 ring-gold ring-offset-4 ring-offset-deep transition-transform duration-300 hover:scale-[1.03] ${big ? 'size-28 lg:size-32' : 'size-16'}`}>
          {url
            ? <img src={url} alt="" className="size-full object-cover" />
            : <span className={`grid size-full place-items-center bg-[#fde3e0] font-display text-[var(--color-base)] ${big ? 'text-4xl' : 'text-xl'}`}>{initials(name)}</span>}
          <span aria-hidden className="absolute inset-0 grid place-items-center bg-night/60 text-cream opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <span className="flex flex-col items-center gap-1 text-[0.6875rem] font-semibold uppercase tracking-[0.1em]"><Camera className="size-6" />{url ? 'Change' : 'Add photo'}</span>
          </span>
          {pending ? <span aria-hidden className="absolute inset-0 grid place-items-center bg-night/70"><span className="size-7 animate-spin rounded-full border-2 border-gold border-t-transparent" /></span> : null}
        </button>
        <span aria-hidden className="pointer-events-none absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full border-2 border-deep bg-gold text-ink"><Camera weight="fill" className="size-4" /></span>
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} className="sr-only" tabIndex={-1} aria-hidden />
      {big ? (
        <div className="flex items-center gap-3 text-xs">
          <button type="button" onClick={() => input.current?.click()} disabled={pending} className="font-semibold text-gold hover:text-gold-light">{url ? 'Change photo' : 'Upload a photo'}</button>
          {url ? <button type="button" onClick={remove} disabled={pending} className="inline-flex items-center gap-1 text-blush hover:text-rose"><Trash className="size-3.5" />Remove</button> : null}
        </div>
      ) : null}
      {msg ? <p role="status" className="max-w-[220px] text-center text-xs text-gold-light sm:text-left">{msg}</p> : null}
    </div>
  );
}
