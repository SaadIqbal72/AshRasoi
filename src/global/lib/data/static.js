/**
 * Sample data for the website while Supabase is not connected.
 * The shapes match the database rows mapped in lib/data/supabase.js, and supabase/seed.sql holds the same values.
 */

export const site = {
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

export const slides = [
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
    id: 'live', tab: 'Live tables', eyebrow: 'Tables free right now',
    title: 'Your table,', titleItalic: 'live on the map',
    text: 'See who is in, find a quiet corner and book it before you leave home.',
    primary: { label: 'Open live tables', href: '#live-tables' }, secondary: { label: 'Call the restaurant', href: 'tel:0425550164' },
    image: '/images/hero/live-tables.jpg', imageMobile: '/images/hero/live-tables-mobile.jpg',
  },
];

export const floors = [
  { id: 'ground', level: 0, name: 'Ground floor', description: 'Main hall and terrace', tableCount: 20, seatCount: 92 },
  { id: 'first', level: 1, name: 'First floor', description: 'Family hall and private room', tableCount: 16, seatCount: 88 },
  { id: 'second', level: 2, name: 'Second floor', description: 'Roof terrace', tableCount: 14, seatCount: 54 },
];

/**
 * Every table starts free. Guests only appear when a table has an open visit, which starts when
 * someone scans that table's QR code. With sample data nobody has scanned, so the room is empty
 * apart from the booked tables.
 */
const t = (floorId, rows, reserved) =>
  rows.map(([number, seats, area]) => ({
    number, seats, area, floorId, status: reserved[number] ? 'reserved' : 'free', reservedFor: reserved[number],
  }));

const groundSeats = [2, 4, 4, 6, 4, 4, 4, 2, 6, 4, 8, 4, 4, 6, 6, 4, 4, 8, 4, 4];
const groundRows = groundSeats.map((s, i) => [i + 1, s, i < 12 ? 'Main hall' : i < 16 ? 'Family booth' : 'Terrace']);
const firstSeats = { 21: 8, 22: 8, 23: 6, 24: 6, 25: 6, 26: 6, 27: 4, 28: 6, 29: 8, 30: 4, 31: 4, 32: 6, 33: 4, 34: 4, 35: 4, 36: 4 };
const firstRows = Object.entries(firstSeats).map(([n, s]) => { const k = +n; return [k, s, k < 23 ? 'Private room' : k < 27 ? 'Family booth' : k < 35 ? 'Family hall' : 'Window lounge']; });
const secondSeats = { 37: 4, 38: 4, 39: 4, 40: 2, 41: 4, 42: 2, 43: 6, 44: 4, 45: 4, 46: 4, 47: 4, 48: 2, 49: 6, 50: 4 };
const secondRows = Object.entries(secondSeats).map(([n, s]) => { const k = +n; return [k, s, k < 39 ? 'Sofa lounge' : 'Open deck']; });

export const tables = [
  ...t('ground', groundRows, { 11: '8:30 PM' }),
  ...t('first', firstRows, { 29: '9:00 PM' }),
  ...t('second', secondRows, { 41: '8:45 PM' }),
];

const dish = (id, name, description, price, extra = {}) =>
  ({ id, name, description, price, tags: [], isAvailable: true, ...extra });

// The plates on the home page slider. The first three are the ones guests ask for by name.
export const signature = [
  dish('charcoal-karahi', 'Charcoal karahi', 'Half chicken, tomato, green chilli', 1450, { image: '/images/dishes/karahi-tall.jpg', tags: ['spicy'], href: '/menu/charcoal-karahi', isSignature: true }),
  dish('sindhi-biryani', 'Sindhi biryani', 'Potato, saffron, slow steam', 690, { image: '/images/dishes/biryani-tall.jpg', tags: ['spicy'], href: '/menu/sindhi-biryani', isSignature: true }),
  dish('seekh-kebab', 'Seekh kebab', 'Four skewers, beef, mint raita', 980, { image: '/images/dishes/kebab-tall.jpg', href: '/menu/seekh-kebab', isSignature: true }),
  dish('grilled-beef-steak', 'Grilled beef steak', 'Herb butter and charred potato', 2490, { image: '/images/menu/steak.jpg', href: '/menu/grilled-beef-steak' }),
  dish('fire-wings', 'Fire wings', 'Eight pieces, garlic dip', 790, { image: '/images/menu/wings.jpg', tags: ['spicy'], href: '/menu/fire-wings' }),
  dish('ash-chicken-burger', 'Ash chicken burger', 'Smoked mayo, house pickles', 690, { image: '/images/menu/burger.jpg', href: '/menu/ash-chicken-burger' }),
  dish('tandoori-pizza', 'Tandoori pizza', 'Tikka, onion, green chilli', 1290, { image: '/images/menu/pizza.jpg', tags: ['spicy'], href: '/menu/tandoori-pizza' }),
  dish('gulab-jamun', 'Gulab jamun', 'Two pieces, warm, rose syrup', 320, { image: '/images/menu/jamun.jpg', tags: ['vegetarian'], href: '/menu/gulab-jamun' }),
];

export const menu = [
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

export const events = [
  { id: 'weddings', title: 'Weddings and big families', text: 'The whole hall, up to 180 guests', image: '/images/places/long-hall.jpg' },
  { id: 'private', title: 'Birthdays and office dinners', text: 'Private side, 12 to 40 guests', image: '/images/places/private-dinner.jpg' },
];

// Sample reviews until real ones are added in the dashboard. The site marks them as samples.
export const review = {
  id: 'r1', quote: 'We picked table 15 on the map, walked in and the sofa was waiting for us.',
  author: 'Hira Qureshi, family dinner', isSample: true,
};
export const reviews = [
  { id: 'r1', quote: 'We picked table 15 on the map, walked in and the sofa was waiting for us. The karahi came out still bubbling.', author: 'Hira Qureshi', note: 'Family dinner, Gulberg', rating: 5, isSample: true },
  { id: 'r2', quote: 'Best seekh kebab in Lahore, and I have tried them all. Soft inside, smoky outside, and the raita is made fresh.', author: 'Usman Tariq', note: 'Dinner for two, DHA Phase 5', rating: 5, isSample: true },
  { id: 'r3', quote: 'Ordered biryani for the office at 1 PM and it was on our desks by 1:40, hot and properly packed.', author: 'Sana Malik', note: 'Office lunch, delivery', rating: 5, isSample: true },
  { id: 'r4', quote: 'They hosted my mother’s 60th birthday on the terrace. The team handled the cake, the music and forty guests without a single slip.', author: 'Ahmed Raza', note: 'Birthday, 40 guests', rating: 5, isSample: true },
  { id: 'r5', quote: 'Bell booked our table in English while my father chatted with it in Urdu. Funny, quick and it actually worked.', author: 'Mariam Iqbal', note: 'Booked with Bell', rating: 4, isSample: true },
  { id: 'r6', quote: 'The naan comes to the table so fast you can still hear it crackle. Ask for extra green chilli with the karahi.', author: 'Bilal Sheikh', note: 'Regular since 2015, Johar Town', rating: 5, isSample: true },
];

// Photos for the gallery page and the home page gallery. ratio is width / height.
export const gallery = [
  { src: '/images/menu/karahi.jpg', alt: 'Karahi, straight from the fire', tag: 'Food', ratio: 0.78 },
  { src: '/images/places/main-hall.jpg', alt: 'Main hall, Gulberg', tag: 'Rooms', ratio: 1.47 },
  { src: '/images/menu/burger.jpg', alt: 'Ash chicken burger', tag: 'Food', ratio: 1.29 },
  { src: '/images/pages/room.jpg', alt: 'Lunch in DHA Phase 5', tag: 'Rooms', ratio: 1.38 },
  { src: '/images/menu/biryani.jpg', alt: 'Sindhi biryani', tag: 'Food', ratio: 0.8 },
  { src: '/images/pages/chef.jpg', alt: 'The open kitchen', tag: 'Kitchen', ratio: 1.47 },
  { src: '/images/menu/steak.jpg', alt: 'Grilled beef steak', tag: 'Food', ratio: 1.47 },
  { src: '/images/pages/private.jpg', alt: 'A winter wedding table', tag: 'Events', ratio: 1.27 },
  { src: '/images/menu/jamun.jpg', alt: 'Gulab jamun', tag: 'Food', ratio: 1.47 },
  { src: '/images/pages/weddings.jpg', alt: 'The long hall, set for a wedding', tag: 'Events', ratio: 1.56 },
  { src: '/images/pages/market.jpg', alt: 'From the morning market', tag: 'Kitchen', ratio: 1.4 },
  { src: '/images/menu/naan.jpg', alt: 'Roghni naan', tag: 'Food', ratio: 2.06 },
];

export const branches = [
  { id: 'gulberg', slug: 'gulberg', name: 'Gulberg', address: 'Main Boulevard, Gulberg III', hours: 'Every day, 1:00 PM to 1:00 AM', phone: '042 555 0164', image: '/images/places/gulberg.jpg', isOpen: true, liveNote: '14 tables free now' },
  { id: 'dha-phase-5', slug: 'dha-phase-5', name: 'DHA Phase 5', address: 'Sector C, DHA Phase 5', hours: 'Every day, 1:00 PM to 1:00 AM', phone: '042 555 0165', image: '/images/places/dha-phase-5.jpg', isOpen: true, liveNote: '3 tables free now' },
  { id: 'johar-town', slug: 'johar-town', name: 'Johar Town', address: 'Block G, Johar Town', hours: 'Every day, 1:00 PM to 1:00 AM', phone: '042 555 0166', image: '/images/places/johar-town.jpg', isOpen: false, liveNote: 'Opens at 1:00 PM' },
];
