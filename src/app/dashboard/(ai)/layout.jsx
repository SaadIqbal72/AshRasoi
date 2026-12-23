import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** AI insights (Bell): the same menu and white working area as the waiter and cashier screens. */
export default function AiLayout({ children }) {
  return <StaffShell next="/dashboard/ai">{children}</StaffShell>;
}
