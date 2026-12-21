import type { Metadata, Viewport } from 'next';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource-variable/inter';
import './globals.css';
import { CartProvider } from '@/components/cart/CartProvider';
import { Splash } from '@/components/ui/Splash';

export const metadata: Metadata = {
  title: { default: 'Ash Rasoi, Pakistani charcoal kitchen in Lahore', template: '%s | Ash Rasoi' },
  description: 'Karahi from the flame, bread from the tandoor. See free tables live on our 3D map and book in a minute.',
};

export const viewport: Viewport = { themeColor: '#4A0A10' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* skip the opening splash when it was already seen in this visit */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(sessionStorage.getItem('ash-splash')=='1')document.documentElement.classList.add('splash-seen')}catch(e){}" }} />
      </head>
      <body className="min-h-dvh bg-base text-cream">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-gold focus:px-4 focus:py-2 focus:text-ink">Skip to content</a>
        <Splash />
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
