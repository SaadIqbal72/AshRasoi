/** Large faint flame logo used as a watermark behind some sections. */
export function Monogram({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={`pointer-events-none absolute select-none ${className}`}>
      <g fill="var(--color-gold)" fillOpacity="0.035" stroke="var(--color-gold)" strokeOpacity="0.09" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 5C21 12 30 15 30 25A10 10 0 0 1 10 25C10 20 13 18 14 14C16 16 17 17 17 19C19 16 20 11 20 5Z" />
        <path d="M7 36H33" fill="none" />
      </g>
    </svg>
  );
}
