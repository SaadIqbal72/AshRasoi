import Link from 'next/link';

export function FlameMark({ className = 'size-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden className={className}>
      <path d="M20 5C21 12 30 15 30 25A10 10 0 0 1 10 25C10 20 13 18 14 14C16 16 17 17 17 19C19 16 20 11 20 5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M7 36H33" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ name, large }: { name: string; large?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-3 text-cream" aria-label={`${name}, home`}>
      <FlameMark className={`${large ? 'size-9' : 'size-7'} text-gold`} />
      <span className={`font-display ${large ? 'text-[1.75rem]' : 'text-[1.375rem]'} leading-none`}>{name}</span>
    </Link>
  );
}
