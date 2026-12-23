import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** Kitchen screens: the same menu and white working area as the waiter and cashier screens. */
export default function KitchenLayout({ children }) {
  return <StaffShell next="/dashboard/kitchen">{children}</StaffShell>;
}
