/** Shapes for the guest-at-the-table flow (QR code on the table). They match the database functions get_menu and get_visit. */
export type TOption = { id: string; name: string; detail?: string | null; priceChange: number };
export type TGroup = { id: string; name: string; required: boolean; options: TOption[] };
export type TItem = {
  id: string; categoryId: string; name: string; short: string; description: string; price: number; image: string | null;
  minutes: number; available: boolean; popular: boolean; rating: number; ratings: number; groups: TGroup[]; tags?: string[];
};
export type TMenu = { categories: { id: string; name: string }[]; items: TItem[] };

export type TStatus = 'new' | 'accepted' | 'cooking' | 'ready' | 'served' | 'cancelled';
export type TOrderItem = { id: string; menuItemId: string | null; name: string; options: string; quantity: number; lineTotal: number; image: string | null; stars: number | null };
export type TOrder = { id: string; no: number; status: TStatus; note: string; total: number; minutes: number; placedAt: string; events: Partial<Record<TStatus, string>>; items: TOrderItem[] };
export type TVisit = {
  status: 'open' | 'bill_requested' | 'closed'; openedAt: string; restaurant: string; branch: string; address: string | null;
  table: number; area: string; waiterCalled: boolean; paid: boolean; total: number; orders: TOrder[];
};
export type TCartLine = { key: string; itemId: string; optionIds: string[]; quantity: number };

export type Result<T> = { ok: true; data: T } | { ok: false; error: string; code: string };

/** Bell at the table: what it can show under a message. */
export type TBellCard =
  | { type: 'quick'; options: string[] }
  | { type: 'dishes'; dishes: { id: string; name: string; short: string; price: number; image: string | null; quantity: number; choose: boolean }[] }
  | { type: 'link'; label: string; href: string };
export type TBellMessage = { from: 'bell' | 'guest'; text: string; cards?: TBellCard[] };
