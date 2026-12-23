import { Clock, HandCoins, Users, Wallet } from '@phosphor-icons/react/dist/ssr';
import { Kpi } from '@/dashboard/waiter-and-cashier/components/Kpi';
import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { rs } from '@/dashboard/waiter-and-cashier/lib/format';
import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { pkDate } from '@/dashboard/lib/when';
import { Payroll } from '@/dashboard/team/components/Payroll';
import { getPayroll } from '@/dashboard/team/lib/data';
import { isMonth, monthName, monthOf } from '@/dashboard/team/lib/team';

export const metadata = { title: 'Payroll' };

/** Pay for one month: worked out from pay, clock times, unpaid leave, bonuses, deductions and advances. Owners and managers only. */
export default async function PayrollPage({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/payroll');
  const thisMonth = monthOf(pkDate());
  const month = isMonth(sp.month) ? `${sp.month}-01` : thisMonth;
  let d, error = null;
  try { d = await getPayroll(ctx.branch.restaurantId, month); } catch (e) { error = e.message; }
  const head = <TopBar title="Payroll" sub={`${ctx.branch.restaurant}, ${monthName(month)}`} who={ctx.who} newOrder={false} />;
  if (!d) return <>{head}<p role="alert" className="m-6 rounded-[12px] bg-white p-6 text-center text-sm text-[#5f5f66] ring-1 ring-[#e6e6e9]">{error ?? 'Only owners and managers can see payroll.'}</p></>;
  const unpaid = d.people.filter((p) => !p.slip && p.pay);
  const paid = d.people.filter((p) => p.slip);
  const noPay = d.people.filter((p) => !p.pay).length;
  const hours = d.people.reduce((x, p) => x + (p.calc?.hours ?? 0), 0);
  return (
    <>
      {head}
      <div className="grid gap-4 px-5 pt-5 sm:grid-cols-2 lg:px-6 xl:grid-cols-4">
        <Kpi dark icon={Wallet} label="Still to pay" value={rs(unpaid.reduce((x, p) => x + p.calc.net, 0))} sub={`${unpaid.length} ${unpaid.length === 1 ? 'person' : 'people'}`} />
        <Kpi icon={HandCoins} label="Paid" value={rs(paid.reduce((x, p) => x + p.slip.net, 0))} sub={`${paid.length} payslips`} />
        <Kpi icon={Users} label="People" value={d.people.length} sub={noPay ? `${noPay} without a pay set` : 'Everyone has a pay set'} />
        <Kpi icon={Clock} label="Hours worked" value={`${Math.round(hours).toLocaleString('en-PK')} h`} sub="From finished clock times" />
      </div>
      <Payroll d={d} month={month} thisMonth={thisMonth} restaurant={ctx.branch.restaurant} />
    </>
  );
}
