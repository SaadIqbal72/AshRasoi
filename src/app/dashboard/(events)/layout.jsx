import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** Events screens: the same menu and white working area as the waiter and cashier screens. */
export default function EventsLayout({ children }) {
  return <StaffShell next="/dashboard/events">{children}</StaffShell>;
}
