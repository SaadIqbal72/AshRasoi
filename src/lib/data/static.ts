/**
 * Sample data for the website while Supabase is not connected.
 * The shapes match src/types/domain.ts, and supabase/seed.sql holds the same values.
 */
import type { Branch, DiningTable, EventPackage, Floor, HeroSlide, MenuGroup, Review, SiteInfo, Dish } from '@/types/domain';

export const site: SiteInfo = {
  name: 'Ash Rasoi',
  tagline: 'A Pakistani charcoal kitchen. Come for the karahi, stay for the fire.',
  phone: '042 555 0164',
  email: 'hello@ashrasoi.example',
  socials: [
    { label: 'Instagram', href: '#', icon: 'instagram' },
    { label: 'Facebook', href: '#', icon: 'facebook' },
    { label: 'TikTok', href: '#', icon: 'tiktok' },
    { label: 'WhatsApp', href: '#', icon: 'whatsapp' },
  ],
};

export const slides: HeroSlide[] = [
  {
    id: 'karahi', tab: 'Charcoal karahi', eyebrow: 'Pakistani charcoal kitchen, Lahore',
    title: 'Fire, spice', titleItalic: 'and good company',
    text: 'Karahi from the flame, bread from the tandoor and a table that is ready when you are.',
    primary: { label: 'Reserve a table', href: '/live-tables' }, secondary: { label: 'See who is here', href: '#live-tables', live: true },
    image: '/images/hero/karahi.jpg', imageMobile: '/images/hero/karahi-mobile.jpg',
  },
  {
    id: 'biryani', tab: 'Sindhi biryani', eyebrow: 'Sindhi biryani, Rs 690',
    title: 'Slow rice,', titleItalic: 'big appetite',
    text: 'Saffron, potato and tender chicken, sealed in a heavy pot and steamed slowly.',
    primary: { label: 'Order the biryani', href: '/menu' }, secondary: { label: 'See the full menu', href: '/menu' },
    image: '/images/hero/biryani.jpg', imageMobile: '/images/hero/biryani-mobile.jpg',
  },
  {
    id: 'kebab', tab: 'Seekh kebab', eyebrow: 'Seekh kebab, Rs 980',
    title: 'Straight off', titleItalic: 'the charcoal',
    text: 'Hand minced beef on iron skewers, turned over red coals and served within two minutes.',
    primary: { label: 'Order the kebab', href: '/menu' }, secondary: { label: 'See the full menu', href: '/menu' },
    image: '/images/hero/kebab.jpg', imageMobile: '/images/hero/kebab-mobile.jpg',
  },
  {
    id: 'live', tab: 'Live tables', eyebrow: '14 tables free right now',
    title: 'Your table,', titleItalic: 'live on the map',
    text: 'See who is in, find a quiet corner and book it before you leave home.',
    primary: { label: 'Open live tables', href: '#live-tables' }, secondary: { label: 'Call the restaurant', href: 'tel:0425550164' },
    image: '/images/hero/live-tables.jpg', imageMobile: '/images/hero/live-tables-mobile.jpg',
  },
];

export const floors: Floor[] = [
  { id: 'ground', level: 0, name: 'Ground floor', description: 'Main hall and terrace', tableCount: 20, seatCount: 92 },
  { id: 'first', level: 1, name: 'First floor', description: 'Family hall and private room', tableCount: 16, seatCount: 88 },
  { id: 'second', level: 2, name: 'Second floor', description: 'Roof terrace', tableCount: 14, seatCount: 54 },
];

type Row = [number, number, string];
const t = (floorId: string, rows: Row[], free: number[], soon: Record<number, number>, reserved: Record<number, string>): DiningTable[] =>
  rows.map(([number, seats, area]) => ({
    number, seats, area, floorId,
    status: free.includes(number) ? 'free' : soon[number] ? 'soon' : reserved[number] ? 'reserved' : 'seated',
    freeInMinutes: soon[number], reservedFor: reserved[number],
  }));

const groundSeats = [2, 4, 4, 6, 4, 4, 4, 2, 6, 4, 8, 4, 4, 6, 6, 4, 4, 8, 4, 4];
const groundRows: Row[] = groundSeats.map((s, i) => [i + 1, s, i < 12 ? 'Main hall' : i < 16 ? 'Family booth' : 'Terrace']);
const firstSeats: Record<number, number> = { 21: 8, 22: 8, 23: 6, 24: 6, 25: 6, 26: 6, 27: 4, 28: 6, 29: 8, 30: 4, 31: 4, 32: 6, 33: 4, 34: 4, 35: 4, 36: 4 };
const firstRows: Row[] = Object.entries(firstSeats).map(([n, s]) => { const k = +n; return [k, s, k < 23 ? 'Private room' : k < 27 ? 'Family booth' : k < 35 ? 'Family hall' : 'Window lounge']; });
const secondSeats: Record<number, number> = { 37: 4, 38: 4, 39: 4, 40: 2, 41: 4, 42: 2, 43: 6, 44: 4, 45: 4, 46: 4, 47: 4, 48: 2, 49: 6, 50: 4 };
const secondRows: Row[] = Object.entries(secondSeats).map(([n, s]) => { const k = +n; return [k, s, k < 39 ? 'Sofa lounge' : 'Open deck']; });

export const tables: DiningTable[] = [
  ...t('ground', groundRows, [2, 6, 15, 18, 20], { 7: 10, 16: 20 }, { 11: '8:30 PM' }),
  ...t('first', firstRows, [23, 27, 30, 35], { 25: 15, 32: 25 }, { 29: '9:00 PM' }),
  ...t('second', secondRows, [38, 40, 42, 46, 48], { 44: 10 }, { 41: '8:45 PM' }),
];

const dish = (id: string, name: string, description: string, price: number, extra: Partial<Dish> = {}): Dish =>
  ({ id, name, description, price, tags: [], isAvailable: true, ...extra });

export const signature: Dish[] = [
  dish('charcoal-karahi', 'Charcoal karahi', 'Half chicken, tomato, green chilli', 1450, { image: '/images/dishes/karahi-tall.jpg', tags: ['spicy'] }),
  dish('sindhi-biryani', 'Sindhi biryani', 'Potato, saffron, slow steam', 690, { image: '/images/dishes/biryani-tall.jpg', tags: ['spicy'] }),
  dish('seekh-kebab', 'Seekh kebab', 'Four skewers, beef, mint raita', 980, { image: '/images/dishes/kebab-tall.jpg' }),
];

export const menu: MenuGroup[] = [
  { id: 'charcoal', title: 'From the charcoal', dishes: [
    dish('seekh-kebab', 'Seekh kebab', 'Beef, coriander, mint raita', 980),
    dish('chicken-tikka', 'Chicken tikka', 'Leg piece, lemon, onion', 620),
    dish('beef-steak', 'Grilled beef steak', 'Herb butter, charred potato', 2490),
    dish('ash-platter', 'Ash platter for four', 'Kebab, tikka, wings, naan', 4200),
  ] },
  { id: 'pot', title: 'From the pot', dishes: [
    dish('charcoal-karahi', 'Charcoal karahi', 'Half chicken, green chilli', 1450, { tags: ['spicy'] }),
    dish('sindhi-biryani', 'Sindhi biryani', 'Potato, saffron, raita', 690, { tags: ['spicy'] }),
    dish('daal-tadka', 'Daal tadka', 'Yellow lentils, burnt garlic', 480, { tags: ['vegetarian'] }),
    dish('roghni-naan', 'Roghni naan', 'Sesame, butter, tandoor', 120, { tags: ['vegetarian'] }),
  ] },
];

export const events: EventPackage[] = [
  { id: 'weddings', title: 'Weddings and big families', text: 'The whole hall, up to 180 guests', image: '/images/places/long-hall.jpg' },
  { id: 'private', title: 'Birthdays and office dinners', text: 'Private side, 12 to 40 guests', image: '/images/places/private-dinner.jpg' },
];

export const review: Review = {
  id: 'r1', quote: 'We picked table 15 on the map, walked in and the sofa was waiting for us.',
  author: 'Hira Qureshi, family dinner', isSample: true,
};

export const branches: Branch[] = [
  { id: 'gulberg', slug: 'gulberg', name: 'Gulberg', address: 'Main Boulevard, Gulberg III', hours: 'Every day, 1:00 PM to 1:00 AM', phone: '042 555 0164', image: '/images/places/gulberg.jpg', isOpen: true, liveNote: '14 tables free now' },
  { id: 'dha-phase-5', slug: 'dha-phase-5', name: 'DHA Phase 5', address: 'Sector C, DHA Phase 5', hours: 'Every day, 1:00 PM to 1:00 AM', phone: '042 555 0165', image: '/images/places/dha-phase-5.jpg', isOpen: true, liveNote: '3 tables free now' },
  { id: 'johar-town', slug: 'johar-town', name: 'Johar Town', address: 'Block G, Johar Town', hours: 'Every day, 1:00 PM to 1:00 AM', phone: '042 555 0166', image: '/images/places/johar-town.jpg', isOpen: false, liveNote: 'Opens at 1:00 PM' },
];
