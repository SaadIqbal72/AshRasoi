'use client';
import { ChatCircleDots, CheckCircle, Clock, Globe, Headset, PaperPlaneTilt, QrCode, Star, WhatsappLogo } from '@/global/components/icons';

/**
 * Bell's face. A simple drawing until the robot from Figma is exported:
 * put it at public/images/bell/bell.png and pass src="/images/bell/bell.png".
 */
export function BellFace({ size = 32, src, className = '' }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} className={`shrink-0 rounded-full object-cover ${className}`} style={{ width: size, height: size }} />;
  }
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden className={`shrink-0 ${className}`}>
      <circle cx="20" cy="20" r="20" fill="#fdecea" />
      <rect x="19" y="4" width="2" height="5" rx="1" fill="#d92b20" /><circle cx="20" cy="4" r="2" fill="#d92b20" />
      <rect x="7" y="9" width="26" height="22" rx="10" fill="#fff" stroke="#d5d5da" />
      <rect x="10" y="13" width="20" height="12" rx="6" fill="#1f1f1f" />
      <path d="M14 19.5q2-2.5 4 0M22 19.5q2-2.5 4 0" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M17 22.5q3 2 6 0" stroke="#d92b20" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <rect x="4" y="16" width="3" height="7" rx="1.5" fill="#d92b20" /><rect x="33" y="16" width="3" height="7" rx="1.5" fill="#d92b20" />
    </svg>
  );
}

/** Red on, grey off, as in Figma. */
export function Switch({ on, onChange, label, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={!!on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${on ? 'bg-[#d92b20]' : 'bg-[#8e8e95]'}`}>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${on ? 'left-[18px]' : 'left-0.5'}`} />
    </button>
  );
}

export const CHANNEL = { whatsapp: ['WhatsApp', WhatsappLogo, 'text-[#1c7549]'], website: ['Website', Globe, 'text-[#2453a6]'], qr_menu: ['QR menu', QrCode, 'text-[#3a3a3e]'] };
export function ChannelIcon({ channel, className = 'size-4' }) {
  const [label, I, tone] = CHANNEL[channel] ?? CHANNEL.website;
  return <I weight="fill" className={`${className} ${tone}`} aria-label={label} />;
}

/** Status of a chat, in the list and in the table of latest work. */
const STATUS = {
  booked: ['Booked', 'Confirmed', 'bg-[#e3f4eb] text-[#1c7549]', CheckCircle],
  ordered: ['Ordered', 'Ordered', 'bg-[#e3f4eb] text-[#1c7549]', CheckCircle],
  waiting: ['Waiting', 'Pending', 'bg-[#fff1d1] text-[#855300]', Clock],
  event: ['Event', 'Sent', 'bg-[#fdecea] text-[#b82118]', PaperPlaneTilt],
  with_staff: ['With staff', 'With staff', 'bg-[#d92b20] text-white', Headset],
  rated: ['Rated', 'Rated', 'bg-[#e3f4eb] text-[#1c7549]', Star],
  answered: ['Answered', 'Answered', 'bg-[#f0f0f2] text-[#5f5f66]', ChatCircleDots],
};
export function StatusChip({ status, result, icon }) {
  const [label, resultLabel, tone, I] = STATUS[status] ?? STATUS.answered;
  const muted = result && status === 'with_staff' ? 'bg-[#f0f0f2] text-[#5f5f66]' : tone;
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${muted}`}>{icon ? <I className="size-3.5" aria-hidden /> : null}{result ? resultLabel : label}</span>;
}

export const initials = (n) => String(n ?? '').replace(/^Guest at table (\d+)$/, 'G $1').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || 'G';
export const time = (iso) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }) : '');
export const secs = (ms) => (ms ? `${Math.max(1, Math.round(ms / 1000))} s` : '—');

/** Card with the dark "Table booked" header, used in chats. */
export function BookingCard({ card }) {
  if (!card || card.type !== 'booking') return null;
  return (
    <div className="w-[300px] max-w-full overflow-hidden rounded-[10px] bg-white ring-1 ring-[#e6e6e9]">
      <div className="flex items-start justify-between gap-3 bg-[var(--color-base)] px-4 py-3 text-cream">
        <div><p className="font-semibold">{card.title ?? 'Table booked'}</p><p className="text-xs text-blush">Booking {card.number}</p></div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#e3f4eb] px-2 py-0.5 text-xs font-medium text-[#1c7549]"><CheckCircle className="size-3.5" />Confirmed</span>
      </div>
      <div className="grid grid-cols-3 gap-2 border-t border-dashed border-[#d5d5da] px-4 py-3 text-xs">
        <span><span className="block text-[#5f5f66]">{card.when ?? 'Today'}</span><span className="font-semibold text-[#1f1f1f]">{card.time}</span></span>
        <span><span className="block text-[#5f5f66]">Guests</span><span className="font-semibold text-[#1f1f1f]">{card.guests}</span></span>
        <span className="text-right"><span className="block text-[#5f5f66]">Table</span><span className="font-semibold text-[#1f1f1f]">{card.table}</span></span>
      </div>
    </div>
  );
}

/** Buttons that sit in the maroon top bar. */
export const barBtn = 'inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-semibold transition-colors';
export const barGhost = `${barBtn} text-cream ring-1 ring-cream/40 hover:bg-raise`;
export const barRed = `${barBtn} bg-[#d92b20] text-white hover:bg-[#b82118]`;
export const card = 'rounded-[12px] bg-white ring-1 ring-[#e6e6e9]';
