/**
 * The sign-in card is a receipt coming out of a printer: dark slot on top, paper, torn edge.
 * `wide` is the printer width on desktop; on phones it fills the screen.
 */
export function Receipt({ children, className = '', label }) {
  return (
    <div className={`relative w-full max-w-[560px] pt-2.5 ${className}`}>
      <div aria-hidden className="absolute inset-x-0 top-0 z-10 flex h-5 items-center justify-center rounded-[10px] border border-dash-coal bg-dash-char">
        <span className="h-1 w-[calc(100%-36px)] rounded-full bg-dash-ink" />
      </div>
      <section aria-label={label} className="dash-print relative mx-[12px] sm:mx-[20px]">
        <div className="bg-white px-6 pb-6 pt-8 sm:px-10 sm:pb-8 sm:pt-10">{children}</div>
        <div aria-hidden className="dash-teeth" />
      </section>
    </div>
  );
}

/** Small line at the top of the receipt: "Ash Rasoi, Gulberg ........ 7:51 PM". */
export function ReceiptHead({ left, right }) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between gap-4 text-xs font-medium text-dash-sub">
        <span className="truncate">{left}</span><span className="shrink-0">{right}</span>
      </div>
      <div className="dash-cut mt-3" />
    </div>
  );
}

export function ReceiptTitle({ title, text, as: H = 'h1', size = 'lg', center }) {
  return (
    <div className={`mb-6 ${center ? 'text-center' : ''}`}>
      <H className={`font-semibold tracking-[-0.02em] text-dash-ink ${size === 'lg' ? 'text-[1.875rem] leading-9 sm:text-[2.25rem] sm:leading-10' : 'text-[1.5rem] leading-8 sm:text-[1.875rem] sm:leading-9'}`}>{title}</H>
      {text ? <p className="mt-2 text-[1rem] leading-6 text-dash-sub">{text}</p> : null}
    </div>
  );
}

/** Dashed line, then a small centered link or text. */
export function ReceiptFoot({ children }) {
  return (
    <div className="mt-6">
      <div className="dash-cut" />
      <div className="mt-5 flex flex-wrap items-center justify-center gap-1 text-sm">{children}</div>
    </div>
  );
}
