/** "A 1287" <-> "A-1287" for links. */
export const orderSlug = (n: string) => n.replace(/\s+/g, '-');
export const orderFromSlug = (s: string) => decodeURIComponent(s).replace(/-/g, ' ').toUpperCase();

/** Tracking link for an order. It carries the last 4 phone digits as a light check. */
export const trackHref = (o: { number: string; customer: { phone: string } }) => `/track/${orderSlug(o.number)}?p=${o.customer.phone.replace(/\D/g, '').slice(-4)}`;
