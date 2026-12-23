# Host

Screens for the host stand at the door. Written in JavaScript (`.js` / `.jsx`). Same menu, top bar and colours as the
waiter and cashier screens, which they borrow from `../(waiter-and-cashier)/`.

| Screen | Address | File |
|---|---|---|
| Host stand (tonight) | `/dashboard/host` | `host/page.jsx` → `_components/HostStand.jsx` |
| All bookings (a day or 7 days, search) | `/dashboard/host/bookings` | `host/bookings/page.jsx` → `_components/BookingsList.jsx` |
| Booking calendar (a month, as in Figma) | `/dashboard/host/calendar` | `host/calendar/page.jsx` → `_components/BookingCalendar.jsx` |

The events calendar (`/dashboard/events/calendar`) uses the same `BookingCalendar`. A day's bar shows guests booked against
the seats in the branch: under 35% Quiet, under 60% Busy, then Nearly full.

Shared pieces (booking status, table picker, new booking, walk-in) are in `_components/HostBits.jsx`.

## Host stand

- **Bookings tonight** in three tabs: Coming, Seated, Finished. A service day runs from 6 AM to 6 AM (Pakistan time).
- A booking turns red when the guest is late. The table is held for its hold time (15 minutes), then "hold is over".
- Buttons: Confirm (not confirmed yet), Seat, Move to another table, No show (once it is past the time), Cancel, Guests left.
- **Seat** opens the visit on the table, the same as a guest scanning the QR code, so the floor and the till see it.
  If the booked table is still in use, Seat asks for another table.
- **Waiting list** for walk-ins: how long they have waited against the wait we told them, Table ready (called), Seat, Left.
  Waiting-list requests from the website show under it: add them to the list, or mark them as called back.
- **Tables:** free, booked in the next 90 minutes, guests at the table, asked for the bill. Tap a free table to seat a walk-in there.
- New booking: name, phone, guests, date, time, table, occasion and notes. Taken by phone, WhatsApp or at the door.

## Database

Migration `20261223180000_host_and_events.sql`. New table `host_waitlist`. Functions:
`dash_host`, `dash_reservations`, `dash_book`, `dash_booking_set`, `dash_wait_add`, `dash_wait_set`, `dash_message_done`.

Rules the database keeps:
- Owners, managers, cashiers and waiters can change bookings and the waiting list. Every staff member can see them.
- One booking per table at a time (the reservations table already refuses overlaps). Up to 2 more guests than seats.
- A booking goes Not confirmed → Confirmed → Seated → Left. Confirmed can also become No show or Cancelled; No show can be undone.
- A table with guests at it cannot be seated again until the waiter frees it.
