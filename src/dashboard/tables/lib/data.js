import 'server-only';
import { db } from '@/dashboard/waiter-and-cashier/lib/data';
import { floors, tables } from '@/global/lib/data/static';
import { sampleToken } from '@/global/lib/table-data';

/** Who may see the table QR codes: the token in each code is the table's secret. */
export const canSee = (role) => role === 'owner' || role === 'manager';

function sample() {
  return {
    branch: 'Gulberg',
    floors: floors.map((f) => ({
      id: f.id, level: f.level, name: f.name, description: f.description,
      tables: tables.filter((t) => t.floorId === f.id).map((t) => ({ number: t.number, seats: t.seats, area: t.area, token: sampleToken(t.number), active: true })),
    })),
  };
}

/** Every table of the branch with its QR token, floor by floor. */
export async function getTableQr(branchId) {
  const d = db.isSupabase() ? await db.rpc('dash_table_qr', { p_branch: branchId }) : sample();
  return {
    branch: d.branch, sample: !db.isSupabase(),
    floors: d.floors.map((f) => ({ ...f, tables: (f.tables ?? []).map((t) => ({ ...t, seats: Number(t.seats) })) })),
  };
}
