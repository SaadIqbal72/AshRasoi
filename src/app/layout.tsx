import type { Metadata, Viewport } from 'next';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource-variable/inter';
import './globals.css';
import { CartProvider } from '@/components/cart/CartProvider';

export const metadata: Metadata = {
  title: { default: 'Ash Rasoi, Pakistani charcoal kitchen in Lahore', template: '%s | Ash Rasoi' },
  description: 'Karahi from the flame, bread from the tandoor. See free tables live on our 3D map and book in a minute.',
};

export const viewport: Viewport = { themeColor: '#4A0A10' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-base text-cream">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-gold focus:px-4 focus:py-2 focus:text-ink">Skip to content</a>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
