/** Sample orders and bookings for the account and tracking pages while Supabase is off. */
import type { Booking, PlacedOrder } from '@/types/domain';
import { totals } from '@/lib/pricing';

const karahi = { key: 'k', slug: 'charcoal-karahi', name: 'Charcoal karahi', image: '/images/menu/karahi.jpg', options: 'Half, for two, extra green chilli', unitPrice: 1450, quantity: 1, sizeId: 'half', extraIds: ['green-chilli'] };
const kebab = { key: 's', slug: 'seekh-kebab', name: 'Seekh kebab', image: '/images/menu/kebab.jpg', options: 'Four skewers, mint raita', unitPrice: 980, quantity: 1 };
const lines = [karahi, kebab];
const t = totals(lines, 'delivery', 'ASH10');

export const sampleOrders: PlacedOrder[] = [
  {
    number: 'A 1287', branchName: 'Ash Rasoi, Gulberg', service: 'delivery', lines, code: 'ASH10', totals: t, payment: 'cod', channel: 'website',
    customer: { name: 'Amna Siddiqui', phone: '0300 555 0164', email: 'amna@example.com' }, address: 'Street 12, DHA Phase 5', riderNote: 'Ring the bell at the side gate',
    placedAt: '2026-12-20T14:52:00Z', etaText: 'At your door around 8:32 PM', stage: 'on_the_way', rider: { name: 'Bilal', phone: '0300 555 0170' },
    timeline: [
      { stage: 'received', label: 'Order received', at: '7:52 PM' }, { stage: 'cooking', label: 'On the fire', at: '7:55 PM' },
      { stage: 'on_the_way', label: 'On the way', at: '8:18 PM' }, { stage: 'delivered', label: 'At your door', at: 'About 8:32 PM' },
    ],
  },
  {
    number: 'A 1203', branchName: 'Ash Rasoi, Gulberg', service: 'delivery', channel: 'mobile_app', payment: 'card', stage: 'delivered',
    lines: [{ key: 'b', slug: 'sindhi-biryani', name: 'Sindhi biryani', options: 'Family pot, for four', unitPrice: 2450, quantity: 1 }, { key: 'l', slug: 'sweet-lassi', name: 'Sweet lassi', options: '', unitPrice: 280, quantity: 1 }],
    totals: totals([{ key: 'b', slug: 'x', name: '', options: '', unitPrice: 2450, quantity: 1 }, { key: 'l', slug: 'y', name: '', options: '', unitPrice: 280, quantity: 1 }], 'delivery'),
    customer: { name: 'Amna Siddiqui', phone: '0300 555 0164' }, address: 'Street 12, DHA Phase 5', placedAt: '2026-12-12T15:10:00Z', etaText: 'Delivered', timeline: [],
  },
  {
    number: 'A 1166', branchName: 'Ash Rasoi, Gulberg', service: 'dine_in', channel: 'qr_table', payment: 'wallet', stage: 'delivered',
    lines: [{ key: 'p', slug: 'ash-platter', name: 'Ash platter for four', options: '', unitPrice: 4200, quantity: 1 }],
    totals: totals([{ key: 'p', slug: 'x', name: '', options: '', unitPrice: 4200, quantity: 1 }], 'dine_in'),
    customer: { name: 'Amna Siddiqui', phone: '0300 555 0164' }, placedAt: '2026-12-02T14:00:00Z', etaText: 'Served', timeline: [],
  },
];

export const sampleBookings: Booking[] = [
  { number: '2041', branchName: 'Ash Rasoi, Gulberg', table: 15, floorName: 'Ground floor', area: 'Family booth', dateText: 'Tomorrow', time: '8:30 PM', guests: 6, name: 'Amna Siddiqui', phone: '0300 555 0164', holdUntil: '8:45 PM', channel: 'website', occasion: 'Birthday' },
];
