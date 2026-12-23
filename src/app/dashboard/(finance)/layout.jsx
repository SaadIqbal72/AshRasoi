import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** Analytics, Expenses and Reports: the same menu and working area as the other staff screens. */
export default function FinanceLayout({ children }) {
  return <StaffShell next="/dashboard/analytics">{children}</StaffShell>;
}
