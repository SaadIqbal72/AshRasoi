/**
 * The Ash Rasoi loader: a gold flame that flickers inside a turning ring of light, with embers rising,
 * the name in shimmering gold and a thin bar that keeps moving. The motion stops for guests who ask for less motion.
 * tone "light" is for white pages (the dashboard).
 */
const FLAME = 'M20 5C21 12 30 15 30 25A10 10 0 0 1 10 25C10 20 13 18 14 14C16 16 17 17 17 19C19 16 20 11 20 5Z';
const CORE = 'M20 17C20.6 21 25 22.5 25 27A5 5 0 0 1 15 27C15 24.5 16.5 23.4 17 21.4C18 22.4 18.6 23 18.6 24C19.6 22.4 20 20 20 17Z';

export function MonogramLoader({ label = 'Loading', size = 72, title = 'Ash Rasoi', tone = 'dark' }) {
  const id = `ash-loader-${size}-${tone}`;
  const light = tone === 'light';
  const box = Math.round(size * 1.6);
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: box, height: box }}>
        <span aria-hidden className="loader-glow absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgb(212_175_55/.42),rgb(212_175_55/.08)_45%,transparent_68%)]" />
        <svg viewBox="0 0 120 120" className="relative size-full overflow-visible" aria-hidden>
          <defs>
            <linearGradient id={`${id}-arc`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff3c4" /><stop offset=".45" stopColor="#e9d18a" /><stop offset="1" stopColor="#d4af37" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${id}-fire`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor={light ? '#4a0a10' : '#b8861f'} /><stop offset=".55" stopColor="#d4af37" /><stop offset="1" stopColor="#fff3c4" />
            </linearGradient>
          </defs>
          {/* the ring: a faint track, a long bright arc and a short one going the other way */}
          <circle cx="60" cy="60" r="55" fill="none" stroke={light ? 'rgb(74 10 16 / .1)' : 'rgb(212 175 55 / .16)'} strokeWidth="1.25" />
          <circle className="loader-orbit" cx="60" cy="60" r="55" fill="none" stroke={`url(#${id}-arc)`} strokeWidth="2.75" strokeLinecap="round" strokeDasharray="110 236" />
          <circle className="loader-orbit-back" cx="60" cy="60" r="47" fill="none" stroke="#d4af37" strokeOpacity=".5" strokeWidth="1.25" strokeLinecap="round" strokeDasharray="22 273" />
          {/* the flame and its bright core, on a short hearth line */}
          <g transform="translate(30 25) scale(1.5)">
            <path className="loader-flame" d={FLAME} fill={`url(#${id}-fire)`} />
            <path className="loader-flame loader-flame-core" d={CORE} fill={light ? '#fcf4ea' : '#fff3c4'} fillOpacity=".85" />
            <path d="M9 36.5H31" stroke="#d4af37" strokeWidth="1.4" strokeLinecap="round" />
          </g>
          {[[52, 0], [62, 0.7], [68, 1.3]].map(([x, d]) => (
            <circle key={x} className="loader-ember" cx={x} cy="34" r="1.4" fill="#e9d18a" style={{ animationDelay: `${d}s` }} />
          ))}
        </svg>
      </div>
      <div className="flex flex-col items-center gap-3">
        <p className={`loader-word font-display text-[0.8125rem] font-extrabold uppercase tracking-[0.42em] ${light ? 'loader-word-light' : ''}`}>{title}</p>
        <span aria-hidden className={`loader-bar relative h-[2px] w-28 overflow-hidden rounded-full ${light ? 'bg-[rgb(74_10_16/.1)]' : 'bg-[rgb(212_175_55/.16)]'}`} />
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
