# Finance: Analytics, Expenses and Reports

Written in JavaScript (`.js` / `.jsx`). Same menu, top bar and colours as the waiter and cashier screens. **Owners and managers only.** Everyone else sees a short "owners and managers only" note.

| Screen | Address | Screen file |
|---|---|---|
| Analytics | `/dashboard/analytics?weeks=4\|8\|12\|26` | `_screens/Analytics.jsx` |
| Expenses, with Add expense | `/dashboard/expenses?week=YYYY-MM-DD` (any day of the week) | `_screens/Expenses.jsx`, `_components/Expenses.jsx` |
| Sales report | `/dashboard/reports/sales?days=7\|14\|30\|90` | `_screens/SalesReport.jsx` |
| Profit and loss | `/dashboard/reports/profit-and-loss?month=YYYY-MM` | `_screens/ProfitAndLoss.jsx` |
| Inventory report | `/dashboard/reports/inventory?month=YYYY-MM` | `_screens/InventoryReport.jsx` |
| Employee report | `/dashboard/reports/employees?month=YYYY-MM` | `_screens/EmployeeReport.jsx` |
| Product performance | `/dashboard/reports/products?days=7\|30\|90` | `_screens/Products.jsx` |

Each `page.jsx` only checks who is signed in, then shows its screen from `_screens/`. Charts are plain SVG and HTML in `_components/charts.jsx`, with exact numbers on hover. Every screen has Export, which saves its table as a CSV file.

## Rules

- **Sales** are orders that were not cancelled, counted at the time they were placed. This is the same rule as the other screens. Days are Pakistan days.
- **Expenses:**
  - Expenses belong to a branch. A week runs Sunday to Saturday.
  - *Repeats every week* adds a copy each Saturday, up to today. The latest copy carries the switch, so turning it off stops the copies.
  - *Paid from: Not paid yet* marks an expense as Unpaid.
- **Receipts** are kept in the private storage bucket `expense-receipts`, under `<restaurant id>/`.
  - The browser uploads a receipt straight to storage, using a one-time link from the server. That way photos up to 10 MB work on Vercel too.
  - Opening a receipt gives a link that works for 5 minutes.
- **Profit and loss** uses these lines:
  - Food and drink, Rent, Gas and electricity (utilities), Marketing and Repairs come from Expenses.
  - Other is Delivery and Other.
  - Salaries are the payslip paid for that month. If no payslip was paid yet, it's the pay worked out so far on Payroll.
  - Percentages are of sales.
- **Employee report:**
  - Hours come from Attendance (clock-ins).
  - Late means more than 10 minutes after the shift starts.
  - Absent means a planned shift with no clock-in and no approved leave.
  - Overtime is time over 8 hours in one clock-in.
  - Guest rating is the meal ratings on orders the person took.
  - Teams are grouped by role: chef is Kitchen, waiter is Floor, cashier and manager are Front desk, rider is Delivery.
- **Product performance:**
  - Margin is calculated as `1 − cost of one plate × sold ÷ sales`.
  - Costs are typed in the table, by clicking *Add cost*. They are stored in `menu_item_costs`, which the public menu cannot read.
  - The three cards compare each dish with the middle value (median) of the dishes that have a cost.
- **Inventory report:** stock is not counted in the app yet. With the database, this page says so. Sample mode shows the Figma numbers.

## Database

Migration `supabase/migrations/20261223230000_finance.sql` adds:
- **Tables:** `expenses` and `menu_item_costs`. Both have row-level security on and no policies, so they are reached only through the functions below.
- **Storage:** the bucket `expense-receipts`, with owner and manager policies.
- **Functions:** `dash_expenses`, `dash_expense_save`, `dash_expense_delete`, `dash_expense_receipt`, `dash_fin_sales`, `dash_fin_analytics`, `dash_fin_pnl`, `dash_fin_team`, `dash_fin_products`, `dash_fin_set_cost`.

## Sample mode

`_lib/sample-finance.js` holds made-up numbers close to the Figma screens. You can add and change expenses and dish costs; they are kept until the server restarts. Receipts need the database.
