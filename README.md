# Ash Rasoi website (RestoraOS)

Next.js 16, Tailwind 4 and Supabase. Works on Node.js 20.9 or newer (tested on 20.16).

## Run it

```
npm install
npm run dev
```

Open http://localhost:3000

## Pages

| Page | Address |
|---|---|
| Home | `/` |
| Menu, dish | `/menu`, `/menu/charcoal-karahi` |
| Checkout, order placed, tracking | `/checkout`, `/order/A-1001`, `/track` |
| Live tables, booking form, booked, taken, full | `/live-tables`, `/live-tables/book`, `/live-tables/booked/2041`, `/live-tables/taken`, `/live-tables/full` |
| About, gallery, events, contact | `/about`, `/gallery`, `/events`, `/contact` |
| Sign in, sign up, forgot password, account | `/sign-in`, `/sign-up`, `/forgot-password`, `/account` |
| Ask Bell (chat) | `/chat` |
| Privacy, terms | `/privacy`, `/terms` |

The cart lives in the browser until the order is placed. The order sidebar opens from the bag icon.

## Rules

- Anyone can look at the menu and fill the cart. To **order food**, the guest must sign in. Checkout fills in their name, phone, email and saved addresses.
- **Bell** answers questions for everyone. To **book a table or order food through Bell**, the guest must sign in.
- The flame **loader** shows when the site opens, and the **welcome modal** (Bell and the live map) shows once to each new visitor.

## Payments

- Cash on delivery, cash at the counter and pay at the table: the order goes straight to the kitchen.
- Card and JazzCash or Easypaisa: the guest goes to the payment page (`/pay/...`). It runs in **test mode** now: no money moves,
  and the guest can try a paid or a failed payment. After a failed payment they can try again or pay with cash.
- To take real money, connect a payment company (for example Safepay, PayFast or JazzCash), then switch test mode off in
  Supabase: `update restaurants set payments_test_mode = false;`. The company's webhook then marks orders paid on the server.

## Two modes

Set `NEXT_PUBLIC_DATA_SOURCE` in `.env.local`:

- `static`: sample data, nothing to set up. Orders and bookings are kept in memory and reset when you stop the server.
  Try tracking with order **A 1287** and phone **0300 555 0164**.
- `supabase`: real data in your Supabase project.

## Switch to Supabase

1. Copy `.env.example` to `.env.local`. Add the publishable key from Supabase (Project Settings > API). Set `NEXT_PUBLIC_DATA_SOURCE=supabase`.
2. The database tables and functions are already in your project (`supabase/migrations`). You do not need to run them again.
   The website data (menu, branches, tables) is in `supabase/website_data_for_live_db.sql`. Run it once in the Supabase SQL editor if it is not loaded yet.
3. In Supabase, go to Authentication > URL Configuration:
   - Site URL: `http://localhost:3000` (later your real website address)
   - Redirect URLs: add `http://localhost:3000/auth/callback`
4. Optional: Authentication > Providers > Google, to switch on "Continue with Google".
5. Restart `npm run dev`.

New project from zero: run the files in `supabase/migrations` in order, then `supabase/seed.sql`.

## How the data is kept safe

- The website uses only the public key. Visitors can only call the functions in the migrations, never read tables directly.
- Prices are worked out in the database from the menu, so nobody can change a price in the browser.
- An order or booking page needs the last 4 digits of the phone number, so guessing numbers shows nothing.
- Signed-in guests see only their own orders, bookings and addresses.
- Messages from the contact page are limited to 5 per phone number per hour.

## Folders

The project holds three apps that share one Next.js server: the **website**, **QR ordering** at the table,
and the staff **dashboard**. Code used by more than one of them lives in **global**.

`src/app` only holds routes, because Next.js finds pages there. Each app's pages sit in their own route group
(the name in brackets is not part of the address, so every URL and printed QR code stays the same).
The code behind the pages lives in a folder with the app's name.

```
src/
  app/                          routes only
    layout.jsx  loading.jsx  not-found.jsx  icon.svg     shared shell for every app
    auth/callback/              sign-in link from emails (website and dashboard)
    (website)/                  ashrasoi website, wrapped in the cart
      (main)/                   pages with header and footer: home, menu, checkout, events ...
      (moments)/                full-screen moments: order placed, table booked, message sent, pay
      (account)/                guest sign in, sign up, passwords, rider console
      api/                      bell chat, live tables, order tracking, rider location
    (qr-ordering)/
      t/[token]/                the table: menu, cart, order, bill, bell, rating
      table-qr/                 test QR codes for your own phone
      api/table/bell/           bell at the table
    dashboard/                  staff dashboard pages (layouts and page files only)

  website/                      code behind the website
    components/                 home, menu, cart, checkout, booking, floor, order, rider, ui ...
    actions/                    form actions: checkout, booking, contact, sign in, pay, track
    lib/                        data (sample or Supabase), auth, pricing, booking, times, checks
  qr-ordering/                  code behind QR ordering
    components/  actions/  lib/
  dashboard/                    code behind the dashboard, one folder per area
    components/  lib/  styles/  shared by every dashboard area
    waiter-and-cashier/  kitchen/  host/  events/  team/  ai/  finance/  stock/  business/  auth/
      components/  lib/  screens/  README.md
  global/                       used by more than one app
    components/                 logo, loaders, splash, bell chat, stepper, 3D floor map
    lib/                        Supabase clients, menu and branch data, money format, table data
    styles/globals.css          Tailwind and the colour tokens of every app
    types/
  proxy.js                      keeps the Supabase sign-in fresh on every request

public/images                   photos (menu, places, hero)
supabase/migrations             database tables, security rules and functions
supabase/seed.sql               sample data
```

Rule of thumb: an app imports from its own folder and from `global`, never from another app.
Imports use the `@/` alias for `src/` (for example `@/global/lib/format`).

## Bell and n8n

Bell sends `{ sessionId, message, history, guest }` to `N8N_BELL_WEBHOOK_URL` (guest has name, phone and email, or is null when signed out) and expects `{ text, cards? }` back.
Cards can be `{ type: "link", label, href }`, `{ type: "quick", options: [...] }` or
`{ type: "tables", tables: [{ number, seats, place, note, href }] }`.

## Live tables (what the map shows)

- The map starts empty. People appear at a table only when a guest scans that table's QR code (that opens a visit in `table_sessions`) and stay until the staff close the table.
- A table booked for the next 12 hours shows the word **Reserved** and the time.
- The map asks the server again every 20 seconds (`/api/live`), so a new booking or a new scan shows without a reload.
- Booking a table needs sign in. Signed-out guests go to sign in and come back to the same table.

## Phone numbers

Every phone box formats while you type: `0300 555 0164`. `+92 300...` turns into `0300...`. The format is written under the box.

## Rider live tracking (like Foodpanda)

1. At checkout the guest can press **Use my current location**. That saves the drop-off point on the order.
2. The rider opens **/rider** on their phone and signs in. They see delivery orders that are ready.
3. The rider presses **Take this order**, then **Start the trip**. The phone sends its GPS position every 5 seconds (`/api/rider/location` → `rider_update_location`).
4. The guest's tracking page (`/track/A-1288?p=last 4 digits`) shows a live map with the kitchen, the rider and their home, and the time left. It checks every 5 seconds.
5. The rider presses **Delivered**. Cash orders are marked paid, and the position is deleted.

Online (card or wallet) orders can't be taken until they are paid.

**Add a rider (Supabase mode).** The rider makes an account on the website first. Then run in the SQL editor:

```sql
insert into public.staff (restaurant_id, user_id, role, full_name)
select r.id, u.id, 'rider', 'Imran Khan'
from public.restaurants r, auth.users u
where r.slug = 'ash-rasoi' and u.email = 'rider@example.com';
```

In sample mode anyone signed in can try the rider app.

**Map tiles.** The map uses free OpenStreetMap / CARTO tiles. For a busy live service, move to a paid map provider (Mapbox or Google Maps) for road routes and better time estimates.

**New migrations** (already applied to your Supabase project): `20261222090000_live_tables_reserved_tonight`, `20261222100000_rider_role`, `20261222100100_rider_tracking`.

## Guest at the table (QR code)

The guest scans the QR code on the table. No app and no sign in: the code on the table is the proof they are there.

| Screen | Address | What happens |
|---|---|---|
| Welcome | `/t/<code>` | Shows the table number and floor. See the menu, Ask Bell, Call waiter. |
| Menu | `/t/<code>/menu` | Categories, search, dish sheet with size and extras. |
| Your order | `/t/<code>/cart` | Check the food, add a kitchen note, send to the kitchen. |
| My order | `/t/<code>/order` | Live status every 5 seconds: sent → accepted → cooking → on its way → served, with minutes left. |
| Ask Bell | `/t/<code>/bell` | Bell suggests food (also "order for 4 people"), adds dishes, says how long the food takes and calls the waiter. |
| Bill | `/t/<code>/bill` | All orders of the table on one receipt. "Ask for the bill" tells the waiter. Pay by cash or card at the table. |
| Rate | `/t/<code>/rate` | Stars for each served dish and a note for the chef. |

- Everyone at one table who scans the code shares one visit, one order list and one bill.
- The live floor map shows people at a table as soon as someone scans its code. The table is free again when staff close it.
- The order screen counts down from the moment staff accept the order.
- Bell at the table uses `/api/table/bell`. With `N8N_BELL_WEBHOOK_URL` set, n8n gets `mode: "table"`, the table, its orders and the menu, and can answer with `text`, `cards` and `action: "waiter"`. Without n8n, built-in rules answer.

**Testing.** Open **/table-qr** on your computer.
- Sample mode: pick a table and scan the code with your phone (same Wi-Fi). The sample kitchen accepts after 20 seconds, cooks at 45 seconds and serves at 3 minutes.
- Supabase mode: paste a table's `qr_token` (the page shows the SQL to get them). The order then shows up for staff in the dashboard (next step).
