/** Class names shared by server and client parts of the stock screens. */
export const card = 'rounded-[12px] bg-white ring-1 ring-[#e6e6e9]';
export const th = 'px-3 py-2.5 text-xs font-semibold text-[#b82118]';
export const field = 'h-11 w-full rounded-[10px] bg-white px-3.5 text-[15px] text-[#1f1f1f] outline-none ring-1 ring-[#d5d5da] placeholder:text-[#8e8e95] focus:ring-2 focus:ring-[#1f1f1f] disabled:bg-[#f5f5f6] disabled:text-[#8e8e95]';
export const lbl = 'mb-1.5 block text-sm font-medium text-[#1f1f1f]';
export const hint = 'mt-1 block text-xs text-[#5f5f66]';
export const btnRed = 'inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-[#d92b20] px-5 text-[15px] font-semibold text-white hover:bg-[#b82118] disabled:opacity-60';
export const btnLine = 'inline-flex h-11 items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold text-[#1f1f1f] ring-1 ring-[#d5d5da] hover:bg-[#f5f5f6] disabled:opacity-60';
export const btnSoft = 'inline-flex h-9 items-center gap-1.5 rounded-[8px] px-3 text-sm font-semibold text-[#1f1f1f] ring-1 ring-[#e6e6e9] hover:bg-[#f5f5f6] disabled:opacity-50';
export const chip = (on) => `inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-sm font-medium transition-colors ${on ? 'bg-[var(--color-base)] text-cream' : 'bg-white text-[#3a3a3e] ring-1 ring-[#e6e6e9] hover:bg-[#f5f5f6]'}`;
