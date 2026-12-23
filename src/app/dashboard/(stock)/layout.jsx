import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** Menu, Recipes, Inventory and Purchasing: the same menu and working area as the other staff screens. */
export default function StockLayout({ children }) {
  return <StaffShell next="/dashboard/menu">{children}</StaffShell>;
}
