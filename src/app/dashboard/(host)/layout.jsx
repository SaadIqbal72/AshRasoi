import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** Host screens: the same menu and white working area as the waiter and cashier screens. */
export default function HostLayout({ children }) {
  return <StaffShell next="/dashboard/host">{children}</StaffShell>;
}
