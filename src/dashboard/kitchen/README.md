# Kitchen

Screens for the cooks. Written in JavaScript (`.js` / `.jsx`). Same menu, top bar and colours as the waiter and cashier screens,
which they borrow from `../waiter-and-cashier/`.

| Screen | Address | File |
|---|---|---|
| Kitchen display (tickets) | `/dashboard/kitchen` | `kitchen/page.jsx` → `components/KitchenBoard.jsx`, `Ticket.jsx` |
| Dishes to cook, sold out | `/dashboard/kitchen/dishes` | `kitchen/dishes/page.jsx` → `components/DishTotals.jsx`, `SoldOut.jsx` |

## Kitchen display

- Four lanes, oldest ticket at the top: **To start** (new and accepted), **Cooking**, **Ready to go out**, then **Served** (today's orders that went out: served, picked up, with the rider or delivered, newest first, from `dash_kitchen_served`).
- The big clock on a ticket counts from when the guest ordered. On Ready it counts how long the food has been waiting.
- Red ticket: past the promised time. The bar under the head fills up as the time runs out.
- Buttons: Accept or Reject (new), Start cooking or straight to Ready (accepted), +5 min or Mark ready (cooking),
  Served, Picked up or Rider took it (ready). +5 min tells the floor and the guest the new time.
- Tap a dish to tick it off. Ticks are kept on that device only (the database has no per-dish status).
- Sound on: two short notes when a new ticket comes in. New tickets also get a gold ring for 30 seconds.
- Full screen for a kitchen TV. The screen refreshes by itself every 8 seconds.
- The search box finds a table or order number.

## Dishes and sold out

- **To cook right now:** every dish across the tickets not ready yet, added up, with the tables it is for.
- **Sold out:** a switch per dish. A sold out dish cannot be ordered at the till, by QR or on the website.
  Menu items belong to the restaurant, so this applies to every branch.

## Database

- Tickets use `dash_live` and `dash_set_status` (migration `20261223120000_waiter_cashier.sql`). Chefs may already change orders.
- Sold out uses `dash_set_available` (migration `20261223150000_kitchen.sql`). Owners, managers and chefs only. Already applied.
