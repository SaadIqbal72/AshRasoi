# Menu and stock

Four screens in the dashboard sidebar under **Menu and stock**. The database part is in `supabase/migrations/20261224000000_menu_and_stock.sql`.

| Screen | Address | Who |
| --- | --- | --- |
| Menu | `/dashboard/menu` | Owners and managers change dishes. Chefs see the menu and switch dishes to sold out. |
| Recipes | `/dashboard/recipes` | Owners, managers and chefs. Only owners and managers see costs. |
| Inventory | `/dashboard/inventory` | Owners, managers and chefs: count stock and log waste. Only owners and managers see money and remove items. |
| Purchasing | `/dashboard/purchasing` | Owners and managers. |

## How the numbers work

- **The menu belongs to the restaurant**, so every branch sells the same dishes. A dish that was ever ordered cannot be removed; switch it off instead.
- **Dish photos** go from the browser straight to the public `menu-images` bucket, under `<restaurant id>/`. A new photo also replaces the website's tall and large versions.
- **Stock on the shelf** is worked out each time a screen loads: the last count, plus deliveries since, minus waste since, minus what the dishes sold since used. Orders count once accepted, unless cancelled. Nothing changes the orders tables.
- **A recipe sets the dish cost** (`menu_item_costs`), which Products and Profit and loss use. When a delivery comes in at a new price, the cost of every dish using that item is worked out again.
- **Receiving a purchase order** adds the stock, saves the new prices and, if switched on, adds a Food expense dated today.
- **A count** also saves what the numbers expected. The Inventory report turns the difference into "Missing in counts".
- **Send on WhatsApp** opens WhatsApp with the order typed out, addressed to the supplier's number.

## Files

- `_lib/options.js`: units, groups, waste reasons and helpers. A plain file, so server pages can import it.
- `_lib/data.js`: reads the screens through `dash_menu_admin`, `dash_recipes`, `dash_stock` and `dash_purchasing`. In sample mode it reads `_lib/sample-stock.js`, which is read-only.
- `_lib/actions.js`: every change, as server actions.
- `_components/*`: the client parts. `_screens/*`: the server parts each page renders.
