import 'server-only';
import { headers } from 'next/headers';
import QRCode from 'qrcode';
import { lanAddresses } from './lan';

/**
 * The address a table QR code should open. A phone cannot open "localhost" (that is the phone itself),
 * so on your own computer the Wi-Fi address is used; live (Vercel) uses the address the page was opened on.
 * `ip` picks another Wi-Fi address of this computer when the first one does not work.
 */
export async function qrSite(ip) {
  const all = lanAddresses();
  const host = ip && all.includes(ip) ? ip : all[0];
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  const fixed = env && !/localhost|127\.0\.0\.1/.test(env) ? env : null;
  const h = await headers();
  const seen = h.get('x-forwarded-host') ?? h.get('host') ?? '';
  const live = seen && !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(seen) ? `${h.get('x-forwarded-proto') ?? 'https'}://${seen}` : null;
  const site = (fixed ?? live ?? (host ? `http://${host}:${process.env.PORT ?? 3000}` : 'http://localhost:3000')).replace(/\/$/, '');
  // other Wi-Fi addresses to try, only when the address comes from this computer
  return { site, host, others: !fixed && !live ? all.filter((a) => a !== host) : [] };
}

/** The table link for a QR token. */
export const tableUrl = (site, token) => `${site}/t/${token}`;

/** A QR code as an SVG string, in the Ash Rasoi colours (dark on cream). */
export function qrSvg(url, { dark = '#24060a', light = '#fcf4ea' } = {}) {
  return QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark, light } });
}
