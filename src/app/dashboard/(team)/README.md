# Team: attendance, shifts and leave, payroll

Written in JavaScript (`.js` / `.jsx`). Same menu, top bar and colours as the waiter and cashier screens, which they borrow
from `../(waiter-and-cashier)/`. The Employees screen (`/dashboard/team`, adding and removing people) lives there, not here.

| Screen | Address | File |
|---|---|---|
| Attendance (clock board, time sheet) | `/dashboard/attendance?week=YYYY-MM-DD` | `attendance/page.jsx` → `_components/Attendance.jsx` |
| Shifts and leave (week grid, leave) | `/dashboard/shifts?week=YYYY-MM-DD` | `shifts/page.jsx` → `_components/Shifts.jsx` |
| Payroll (one month) | `/dashboard/payroll?month=YYYY-MM` | `payroll/page.jsx` → `_components/Payroll.jsx` |

A week starts on Monday. Days and months are Pakistan days and months.

## Attendance

- **Clock board:** a tile for everyone at the branch: in since, late (shift started over 10 minutes ago, not in, not on leave),
  on leave, shift later, clocked out. Tap a name and type the 4-digit PIN (the same PIN as Switch person) to clock in or out.
  - A second tap within 2 minutes of clocking in does nothing (a double tap on the pad).
  - 5 wrong PINs lock that person for 5 minutes.
  - Someone still clocked in after 16 hours is clocked out at 16 hours, with a note to check the time.
- **Time sheet** (owners and managers): a week of times, a total per person, Add time for someone who forgot, edit, remove.
  An out time before the in time is the next day. Times added by a manager are marked.

## Shifts and leave

- **Week grid:** people down the side, days across. Click a shift to change or remove it, or + to add one.
  An end before the start is after midnight. At most 16 hours. No two shifts for one person at the same time, none on leave days.
- **Copy last week** copies last week's shifts into this one, skipping clashes and leave.
- **Leave:** annual, sick, unpaid, other. Leave for someone you manage is approved straight away. Asking for your own waits for
  your manager, who approves or declines it. Approved leave can be cancelled.

## Payroll

- Pay per person: by the month, by the day (days with a clock-in) or by the hour (hours less breaks).
- Monthly pay loses one day's pay (pay ÷ days in the month) for each approved **unpaid** leave day.
- Extras for the month: bonus (added), deduction and advance already given (taken off). To pay never goes below 0.
- **Pay** (cash, bank transfer, JazzCash or Easypaisa) saves a numbered payslip with the figures as they were. After that the
  month cannot be changed for that person. Only an owner can undo a payment. Print sends just the payslip to the printer.

## Who can do what

- Everyone signed in can see the clock board and the shifts.
- Owners manage everyone. Managers manage cashiers, waiters, chefs and riders at their own branch (the same rule as Employees).
- Only owners and managers see the time sheet and payroll, and only for the people they manage.

## Database

Migration `supabase/migrations/20261223210000_team_time_and_pay.sql`. New tables `staff_attendance`, `staff_rota`,
`staff_leave`, `staff_pay`, `payroll_items`, `payslips` (row-level security on, no direct access: everything goes through
the functions). They do not point at `staff`, so times and payslips stay after someone leaves the team.

Functions: `dash_clock`, `dash_attendance`, `dash_attendance_save`, `dash_attendance_delete`, `dash_rota`, `dash_rota_save`,
`dash_rota_delete`, `dash_rota_copy`, `dash_leave_save`, `dash_leave_decide`, `dash_payroll`, `dash_set_pay`, `dash_pay_item`,
`dash_pay_item_delete`, `dash_pay`, `dash_unpay`.

## Sample mode

`_lib/sample-team.js`: three weeks of shifts, twelve days of clock times, some leave and pay for the sample team. The sample
person is a manager, so they cannot change the owner or undo a payment. Sample PINs are on the PIN screen.
