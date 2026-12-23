/** The Ash Rasoi flame monogram, drawn and filled in gold while a page loads. */
export function MonogramLoader({ label = 'Loading', size = 72, title = 'Ash Rasoi', tone = 'dark' }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-5">
      <div className="relative" style={{ width: size, height: size }}>
        <span aria-hidden className="loader-glow absolute inset-[-30%] rounded-full bg-[radial-gradient(circle,rgb(212_175_55/.28),transparent_65%)]" />
        <svg viewBox="0 0 40 40" className="relative size-full" aria-hidden>
          <defs>
            <clipPath id={`flame-clip-${size}`}><path d="M20 5C21 12 30 15 30 25A10 10 0 0 1 10 25C10 20 13 18 14 14C16 16 17 17 17 19C19 16 20 11 20 5Z" /></clipPath>
          </defs>
          <g clipPath={`url(#flame-clip-${size})`}><rect className="loader-fill" x="8" y="4" width="24" height="32" fill="var(--color-gold)" opacity=".85" /></g>
          <path className="loader-draw" d="M20 5C21 12 30 15 30 25A10 10 0 0 1 10 25C10 20 13 18 14 14C16 16 17 17 17 19C19 16 20 11 20 5Z" fill="none" stroke="var(--color-gold)" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7 36H33" stroke="var(--color-gold)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>
      <p className={`font-display text-xl ${tone === 'light' ? 'text-[var(--color-base)]' : 'text-cream'}`}>{title}</p>
      <span className="sr-only">{label}</span>
    </div>
  );
}
