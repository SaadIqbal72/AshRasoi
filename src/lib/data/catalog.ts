/**
 * The full website menu (sample data). supabase/seed.sql holds the same dishes.
 */
import type { MenuCategory, MenuItem } from '@/types/domain';

export const categories: MenuCategory[] = [
  { id: 'loved', label: 'Most loved' },
  { id: 'charcoal', label: 'Charcoal' },
  { id: 'karahi', label: 'Karahi' },
  { id: 'rice', label: 'Rice' },
  { id: 'burgers', label: 'Burgers' },
  { id: 'bread', label: 'Bread' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'sweets', label: 'Sweets' },
];

const img = (n: string) => `/images/menu/${n}.jpg`;
const item = (slug: string, name: string, description: string, price: number, categoryIds: string[], image: string, extra: Partial<MenuItem> = {}): MenuItem => ({
  id: slug, slug, name, description, price, categoryIds, image: img(image), tags: [], isAvailable: true, minutes: 20, ...extra,
});

const greenChilli = { id: 'green-chilli', label: 'Extra green chilli', price: 0 };
const raita = { id: 'mint-raita', label: 'Mint raita', price: 90 };
const naan = { id: 'roghni-naan', label: 'Roghni naan', price: 120 };

export const menuItems: MenuItem[] = [
  item('charcoal-karahi', 'Charcoal karahi', 'Half chicken, tomato, green chilli', 1450, ['loved', 'karahi'], 'karahi', {
    tags: ['spicy'], minutes: 25, largeImage: img('karahi-large'),
    longDescription: 'Chicken on the bone, tomato, ginger and green chilli. Cooked hard over charcoal until the oil lifts, then sent out in the pan.',
    sizes: [{ id: 'half', label: 'Half, for two', price: 1450 }, { id: 'full', label: 'Full, for four', price: 2750 }],
    extras: [greenChilli, raita, naan], pairsWith: ['roghni-naan', 'sweet-lassi', 'garden-salad'],
  }),
  item('sindhi-biryani', 'Sindhi biryani', 'Potato, saffron, slow steam, raita', 690, ['loved', 'rice'], 'biryani', {
    tags: ['spicy'], minutes: 15,
    longDescription: 'Saffron rice, potato and tender chicken, sealed in a heavy pot and steamed slowly. Served with mint raita.',
    sizes: [{ id: 'single', label: 'Single plate', price: 690 }, { id: 'family', label: 'Family pot, for four', price: 2450 }],
    extras: [raita, { id: 'salad', label: 'Kachumber salad', price: 150 }], pairsWith: ['sweet-lassi', 'garden-salad', 'gulab-jamun'],
  }),
  item('grilled-beef-steak', 'Grilled beef steak', 'Herb butter and charred potato', 2490, ['loved', 'charcoal'], 'steak', {
    minutes: 25, longDescription: 'Local beef, rested after the grill and finished with herb butter. Charred potato and greens on the side.',
    sizes: [{ id: 'medium', label: 'Medium', price: 2490 }, { id: 'well', label: 'Well done', price: 2490 }],
    extras: [{ id: 'pepper', label: 'Black pepper sauce', price: 180 }, { id: 'fries', label: 'Masala fries', price: 290 }], pairsWith: ['garden-salad', 'mint-margarita'],
  }),
  item('seekh-kebab', 'Seekh kebab', 'Four beef skewers, mint raita', 980, ['loved', 'charcoal'], 'kebab', {
    minutes: 15, longDescription: 'Hand minced beef on iron skewers, turned over red coals and served within two minutes.',
    extras: [greenChilli, naan], pairsWith: ['roghni-naan', 'sweet-lassi', 'garden-salad'],
  }),
  item('ash-chicken-burger', 'Ash chicken burger', 'Smoked mayo, house pickles', 690, ['loved', 'burgers'], 'burger', { isAvailable: false, backAt: 'Back at 7 PM', extras: [{ id: 'cheese', label: 'Cheese slice', price: 90 }, { id: 'fries', label: 'Masala fries', price: 290 }] }),
  item('fire-wings', 'Fire wings', 'Eight pieces, garlic dip', 790, ['loved', 'charcoal'], 'wings', { tags: ['spicy'], minutes: 15, extras: [{ id: 'dip', label: 'Extra garlic dip', price: 60 }] }),
  item('garden-salad', 'Garden salad', 'Cucumber, carrot, sesame', 450, ['loved'], 'salad', { tags: ['vegetarian'], minutes: 8 }),
  item('roghni-naan', 'Roghni naan', 'Sesame and butter, from the tandoor', 120, ['loved', 'bread'], 'naan', { tags: ['vegetarian'], minutes: 6 }),
  item('sweet-lassi', 'Sweet lassi', 'Thick yogurt, cardamom', 280, ['loved', 'drinks'], 'lassi', { tags: ['vegetarian'], minutes: 4 }),
  item('chicken-wrap', 'Tikka wrap', 'Chicken tikka, onion, mint sauce', 590, ['burgers'], 'wrap', { minutes: 12 }),
  item('masala-fries', 'Masala fries', 'Chaat masala, lemon', 290, ['burgers'], 'fries', { tags: ['vegetarian'], minutes: 8 }),
  item('tandoori-pizza', 'Tandoori pizza', 'Tikka, onion, green chilli', 1290, ['bread'], 'pizza', { tags: ['spicy'], minutes: 18 }),
  item('mint-margarita', 'Mint margarita', 'Lemon, mint, crushed ice', 320, ['drinks'], 'marg', { tags: ['vegetarian'], minutes: 4 }),
  item('doodh-patti', 'Doodh patti chai', 'Strong tea, slow boiled in milk', 180, ['drinks'], 'chai', { tags: ['vegetarian'], minutes: 6 }),
  item('gulab-jamun', 'Gulab jamun', 'Two pieces, warm, rose syrup', 320, ['sweets'], 'jamun', { tags: ['vegetarian'], minutes: 5 }),
];

export const findItem = (slug: string) => menuItems.find((m) => m.slug === slug);
