import type { Metadata, Viewport } from 'next';
import { TableProvider } from '@/components/table/TableProvider';

export const metadata: Metadata = { title: 'Your table', robots: { index: false, follow: false } };
export const viewport: Viewport = { themeColor: '#2a0509', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

/** Guest at the table: everything after the QR scan. No sign in needed, the code on the table is the proof. */
export default async function TableLayout({ children, params }: { children: React.ReactNode; params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <TableProvider token={decodeURIComponent(token).slice(0, 80)}>{children}</TableProvider>;
}
