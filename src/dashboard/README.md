# RestoraOS dashboard

The code for the staff dashboard lives in this folder; its pages are in `src/app/dashboard`. Written in JavaScript (`.js` / `.jsx`).
Address: `/dashboard`. The Ash Rasoi website is not changed by it.

```
src/app/dashboard/              pages only (the address is /dashboard/...)
  layout.jsx                    dashboard shell
  (auth)/                       sign in, create account, verify, set up, choose branch, PIN, passwords
  (waiter-and-cashier)/  (kitchen)/  (host)/  (events)/  (team)/  (ai)/  (finance)/  (stock)/  (business)/
                                each area's pages, layout and loader

src/dashboard/                  the code behind those pages (this folder)
  components/                   brand, fields, select, page loader, nav progress
  lib/                          session, Supabase, roles, sample mode, checks, when.js (Pakistan time)
  styles/dashboard.css          dashboard colours (imported once in src/global/styles/globals.css)
  auth/                         sign in and set up: components, lib (server actions), assets (scenes)
  waiter-and-cashier/           live tables, orders, point of sale, team; shared shell, top bar, side menu
  kitchen/                      kitchen display, dishes to cook, sold out
  host/                         host stand, waiting list, all bookings
  events/                       event enquiries, planning board, calendar
  team/                         attendance (PIN clock), shifts and leave, payroll
  ai/                           AI insights: overview, conversations, workflow, meal ratings
  finance/                      analytics, expenses, reports
  stock/                        menu, recipes, inventory, purchasing, suppliers
  business/                     dashboard home, customers, branches, settings
```

Each area folder has `components/` (browser parts), `lib/` (data, actions, options) and sometimes
`screens/` (the server part of a page), plus a README. Pages in `src/app/dashboard/(area)/` stay thin:
they check access and render a screen from here.

## How sign in works

- Owners and managers sign in with Supabase Auth (the same Supabase project as the website).
- A new owner: Create account → code from the email → Set up restaurant. Setting up makes the restaurant,
  one branch, the ground floor, the tables (each with its own QR code) and the owner on the team.
- More than one branch: the person chooses where they work today. The choice is kept on the device.
- Shared till: a manager signs the device in once, then staff tap their ticket and type a 4 digit PIN.
  PINs are stored only as bcrypt hashes in the private schema. 5 wrong tries lock that person for 5 minutes.
- "Keep me signed in" off: the sign-in ends when the browser closes.

Database functions (migration `20261223090000_dashboard_auth.sql`, already applied):
`dash_my_places`, `dash_branch_staff`, `dash_check_pin`, `dash_set_my_pin`, `dash_create_restaurant`.

## Team (/dashboard/team, "Employees" in the menu)

- Someone makes an account on Create account and picks the role they want. That alone opens nothing:
  they wait on "Ask your owner to add you".
- The owner (or a manager) opens Team, types their email, picks role, branch and station. The dashboard opens for them.
- Owners can add anyone and make other owners. Managers can add, change and remove cashiers, waiters, chefs and
  riders, in their own branch. Nobody can change or remove themselves.
- Database functions (migration `20261223170000_dashboard_team.sql`, already applied):
  `dash_team`, `dash_add_member`, `dash_remove_member`.

## Supabase settings

- **6 digit code:** Supabase emails a link by default. To send the code too, open
  Authentication → Emails → "Confirm signup" and add `{{ .Token }}` to the message, for example:
  `Your RestoraOS code is {{ .Token }}`. The link in the email keeps working as well.
- **Redirect URLs:** add `http://localhost:3000/auth/callback` and `https://<your-site>/auth/callback`.
- **Phone sign in** needs the Phone provider (with an SMS service). Until then, people use their email.

## Sample mode

With `NEXT_PUBLIC_DATA_SOURCE=static` nothing is saved. Any email, password `ashrasoi`.
Any 6 digits work as the code. Staff PINs: Ayesha 2580, Hamza 1357, Sana 2468.
