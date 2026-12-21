/** Domain types used by the website. The Supabase layer maps database rows into these. */

export type TableStatus = 'free' | 'seated' | 'soon' | 'reserved';

export interface DiningTable {
  number: number;
  floorId: string;
  seats: number;
  area: string;
  status: TableStatus;
  /** For "soon": minutes until the table opens */
  freeInMinutes?: number;
  /** For "reserved": the time the booking starts, e.g. "8:30 PM" */
  reservedFor?: string;
}

export interface Floor {
  id: string;
  /** 0 = ground, 1 = first, 2 = second (roof) */
  level: 0 | 1 | 2;
  name: string;
  description: string;
  tableCount: number;
  seatCount: number;
}

export interface LiveSnapshot {
  branchId: string;
  guestsInside: number;
  tablesFree: number;
  nextTableInMinutes: number;
  floors: Floor[];
  tables: DiningTable[];
  updatedAt: string;
}

export interface Branch {
  id: string;
  slug: string;
  name: string;
  address: string;
  hours: string;
  phone: string;
  image: string;
  isOpen: boolean;
  /** Short live line shown on the branch card */
  liveNote: string;
}

export interface Dish {
  id: string;
  name: string;
  description: string;
  price: number;
  image?: string;
  tags: ('spicy' | 'vegetarian')[];
  isAvailable: boolean;
}

export interface MenuGroup {
  id: string;
  title: string;
  dishes: Dish[];
}

export interface HeroSlide {
  id: string;
  tab: string;
  eyebrow: string;
  title: string;
  titleItalic: string;
  text: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string; live?: boolean };
  image: string;
  imageMobile: string;
}

export interface EventPackage {
  id: string;
  title: string;
  text: string;
  image: string;
}

export interface Review {
  id: string;
  quote: string;
  author: string;
  isSample: boolean;
}

export interface SiteInfo {
  name: string;
  tagline: string;
  phone: string;
  email: string;
  socials: { label: string; href: string; icon: 'instagram' | 'facebook' | 'tiktok' | 'whatsapp' }[];
}

export interface HomeData {
  site: SiteInfo;
  slides: HeroSlide[];
  live: LiveSnapshot;
  signature: Dish[];
  menu: MenuGroup[];
  events: EventPackage[];
  review: Review;
  branches: Branch[];
}

/* ---------- Menu and ordering ---------- */

export type ServiceMode = 'dine_in' | 'pickup' | 'delivery';
export type PaymentKind = 'cod' | 'card' | 'wallet' | 'pay_at_table';
export type Channel = 'website' | 'mobile_app' | 'chat_bell' | 'whatsapp' | 'phone' | 'qr_table';

export interface MenuCategory { id: string; label: string }

export interface ChoiceOption { id: string; label: string; price: number }
export interface MenuItem extends Dish {
  slug: string;
  categoryIds: string[];
  minutes: number;
  /** Shown when isAvailable is false, e.g. "Back at 7 PM" */
  backAt?: string;
  longDescription?: string;
  largeImage?: string;
  /** Pick one, the first is the default */
  sizes?: ChoiceOption[];
  /** Pick any */
  extras?: ChoiceOption[];
  pairsWith?: string[];
}

export interface CartLine {
  /** item slug + chosen options, so the same dish with other options is its own line */
  key: string;
  slug: string;
  name: string;
  image?: string;
  options: string;
  unitPrice: number;
  quantity: number;
  /** Chosen size and extras, so the server can check the price */
  sizeId?: string;
  extraIds?: string[];
  note?: string;
}

export interface OrderTotals { dishes: number; discount: number; delivery: number; tax: number; total: number }

export type OrderStage = 'received' | 'cooking' | 'on_the_way' | 'delivered' | 'ready' | 'cancelled';

export interface PlacedOrder {
  number: string;
  branchName: string;
  service: ServiceMode;
  lines: CartLine[];
  code?: string;
  totals: OrderTotals;
  payment: PaymentKind;
  /** Online payments only: unpaid, pending, paid or failed */
  paymentStatus?: 'unpaid' | 'pending' | 'paid' | 'failed';
  table?: number;
  channel: Channel;
  customer: { name: string; phone: string; email?: string };
  address?: string;
  riderNote?: string;
  placedAt: string;
  etaText: string;
  stage: OrderStage;
  timeline: { stage: OrderStage; label: string; at?: string }[];
  rider?: { name: string; phone: string };
  /** sample mode: a rider took over, so the order no longer moves forward by the clock */
  riderLocked?: boolean;
}

/* ---------- Table bookings ---------- */

export interface Booking {
  number: string;
  branchName: string;
  table: number;
  floorName: string;
  area: string;
  dateText: string;
  time: string;
  guests: number;
  name: string;
  phone: string;
  email?: string;
  occasion?: string;
  note?: string;
  holdUntil: string;
  channel: Channel;
}

/* ---------- Content pages ---------- */

export interface Address { id: string; label: string; line: string; icon: 'home' | 'office' }
export interface OpeningHours { days: string; hours: string }
