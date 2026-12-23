# Business: Dashboard, Customers, Branches, Settings

Owners and managers only. Anyone else who opens `/dashboard` goes to the live floor, as before.

| Address | What it shows | Database |
| --- | --- | --- |
| `/dashboard` | Today so far against yesterday, sales by hour against the same day last week, what needs a look, kitchen, tables, bookings, who is on shift, top dishes, latest orders, every branch today | `dash_home` |
| `/dashboard/customers` | Everyone who ordered or booked, by phone number (or account), with search, filters and paging. A side panel shows one person's visits | `dash_customers`, `dash_customer` |
| `/dashboard/branches` | Each branch with today, 30 days, tables and staff. The owner adds and changes branches (photo goes to the `menu-images` bucket under `<restaurant>/branches/`) | `dash_branches`, `dash_branch_save` |
| `/dashboard/settings` | Name, kind, tax, delivery fee, test payments (owner saves), and discount codes (owner or manager) | `dash_settings`, `dash_settings_save`, `dash_discount_save`, `dash_discount_delete` |

The database functions are in `supabase/migrations/20261224010000_business_home.sql` and `20261224020000_business_people_places.sql`.
They check the role again; the checks in `_lib/actions.js` only give a clearer message sooner.

- `_lib/options.js`: plain lists, safe to import from server and client files.
- `_lib/data.js`: reads from the database, or `_lib/sample-business.js` in sample mode.
- `_screens/`: the server part of each page. `_components/`: the parts that need the browser.

Suppliers (`/dashboard/suppliers`) lives with the stock screens in `(stock)`.
