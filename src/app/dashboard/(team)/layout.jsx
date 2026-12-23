import { StaffShell } from '@/dashboard/waiter-and-cashier/components/StaffShell';

/** Attendance, shifts and leave, payroll: the same menu and white working area as the waiter and cashier screens. */
export default function TeamTimeLayout({ children }) {
  return <StaffShell next="/dashboard/attendance">{children}</StaffShell>;
}
