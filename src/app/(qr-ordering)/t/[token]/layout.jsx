import { TableProvider } from '@/qr-ordering/components/TableProvider';

export const metadata = { title: 'Your table', robots: { index: false, follow: false } };
export const viewport = { themeColor: '#2a0509', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

/** Guest at the table: everything after the QR scan. No sign in needed, the code on the table is the proof. */
export default async function TableLayout({ children, params }) {
  const { token } = await params;
  return <TableProvider token={decodeURIComponent(token).slice(0, 80)}>{children}</TableProvider>;
}
