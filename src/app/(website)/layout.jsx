import { CartProvider } from '@/website/components/cart/CartProvider';
import { ScrollReveal } from '@/website/components/ui/ScrollReveal';

/**
 * Every website page shares one cart, so it survives moving between the menu, checkout and order pages.
 * ScrollReveal sits here too, so every page (main, moments and sign in) starts at the top and gets the same motion.
 */
export default function WebsiteLayout({ children }) {
  return <CartProvider>{children}<ScrollReveal /></CartProvider>;
}
