import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** Dashboard, Customers, Branches and Settings: the same menu and working area as the other staff screens. */
export default function BusinessLayout({ children }) {
  return <StaffShell next="/dashboard">{children}</StaffShell>;
}
