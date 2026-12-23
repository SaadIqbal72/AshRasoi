import { CartProvider } from '@/website/components/cart/CartProvider';

/** Every website page shares one cart, so it survives moving between the menu, checkout and order pages. */
export default function WebsiteLayout({ children }) {
  return <CartProvider>{children}</CartProvider>;
}
