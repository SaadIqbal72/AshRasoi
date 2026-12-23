import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** Tables and QR: the same menu and working area as the other staff screens. */
export default function TablesLayout({ children }) {
  return <StaffShell next="/dashboard/tables">{children}</StaffShell>;
}
