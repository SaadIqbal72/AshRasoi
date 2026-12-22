# Waiter and cashier

Screens for the people on the floor and at the till. Address and file:

| Screen | Address | File |
|---|---|---|
| Live tables, floor view | `/dashboard/live-tables` | `live-tables/page.jsx` → `_components/LiveFloor.jsx` |
| Live table orders (cards) | `/dashboard/live-tables/orders` | `live-tables/orders/page.jsx` → `_components/OrderBoard.jsx` |
| Point of sale, edit item, payment, receipt | `/dashboard/pos` | `pos/page.jsx` → `_components/Pos.jsx`, `Payment.jsx` |
| Orders and order details | `/dashboard/orders` | `orders/page.jsx` → `_components/OrdersList.jsx` |

- `_lib/data.js` reads from Supabase (or the sample store), `_lib/actions.js` changes things.
- Screens refresh by themselves every 8 to 10 seconds, so QR orders from guests show up.
- Prices are always worked out in the database. The till only sends dish, size, extras and how many.

Database (migration `20261223120000_waiter_cashier.sql`, already applied): `dash_live`, `dash_orders`, `dash_order`,
`dash_set_status`, `dash_pos_order`, `dash_take_payment`, `dash_free_table`, `dash_answer_call`, `dash_menu`.

Rules the database keeps:
- An order moves New → Accepted → Cooking → Ready → Served (delivery: Ready → On the way). Reject only before it is ready.
- Cash must cover the bill. A discount over half the bill needs the manager.
- A table is free again only when everything is served and paid.
