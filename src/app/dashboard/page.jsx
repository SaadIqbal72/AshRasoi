import { redirect } from 'next/navigation';

/** The manager dashboard comes in a later step. For now staff land on the live floor. */
export default function DashboardHome() {
  redirect('/dashboard/live-tables');
}
