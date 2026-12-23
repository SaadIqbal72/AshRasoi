# Events

Screens for parties and private events. Written in JavaScript (`.js` / `.jsx`). Same menu, top bar and colours as the
waiter and cashier screens, which they borrow from `../(waiter-and-cashier)/`.

| Screen | Address | File |
|---|---|---|
| Enquiries and the planning board | `/dashboard/events` | `events/page.jsx` → `_components/EventBoard.jsx` |
| Month calendar | `/dashboard/events/calendar` | `events/calendar/page.jsx` → `_components/EventCalendar.jsx` |

The form to plan an event is `_components/EventEditor.jsx`. Stages and choices are in `_lib/events.js`.

## How it works

- **New enquiries** come from the Events page of the website. Start planning turns one into an event (and takes it
  off the list), Not an event just closes it.
- An event moves **Talking → Quote sent → Booked**, then **Done**, or **Lost** if they do not book.
- Each event keeps: guest, phone, kind, date and time, hours, guests, where, package, quote, deposit taken and notes.
  The form shows what is still to pay, and the price per guest.
- Booked needs a date and the number of guests. Quote sent needs the price.
- The calendar shows a month, Monday first: booked dark, quotes gold, talking grey, done blue.

## Database

Migration `20261223180000_host_and_events.sql`. New table `event_bookings`. Functions: `dash_events`, `dash_event_save`,
`dash_message_done`. Owners, managers and cashiers can save events. Every staff member can see them.
