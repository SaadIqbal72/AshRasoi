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

## Two modes

Set `NEXT_PUBLIC_DATA_SOURCE` in `.env.local`:

- `static`: sample data, nothing to set up. Orders and bookings are kept in memory and reset when you stop the server.
  Try tracking with order **A 1287** and phone **0300 555 0164**.
- `supabase`: real data in your Supabase project.

## Switch to Supabase

1. Copy `.env.example` to `.env.local`. Add the publishable key from Supabase (Project Settings > API). Set `NEXT_PUBLIC_DATA_SOURCE=supabase`.
2. The database tables and functions are already in your project (`supabase/migrations`). You do not need to run them again.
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

```
src/app/(site)       pages with header and footer
src/app/(bare)       full-screen pages (order placed, table booked, message sent)
src/app/(auth)       sign in, sign up, passwords
src/app/actions      form actions (checkout, booking, contact, sign in)
src/app/api/bell     Bell chat. Sends to n8n when N8N_BELL_WEBHOOK_URL is set
src/components       parts of the pages (floor map, cart, checkout, menu ...)
src/lib/data         data: static.ts + catalog.ts (sample), supabase.ts (database), index.ts and orders.ts (switch)
supabase/migrations  database tables, security rules and functions
supabase/seed.sql    sample data
```

## Bell and n8n

Bell sends `{ sessionId, message, history }` to `N8N_BELL_WEBHOOK_URL` and expects `{ text, cards? }` back.
Cards can be `{ type: "link", label, href }`, `{ type: "quick", options: [...] }` or
`{ type: "tables", tables: [{ number, seats, place, note, href }] }`.
