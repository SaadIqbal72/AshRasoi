import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { Export, Period } from '@/dashboard/finance/components/Bar';
import { SampleNote } from '@/dashboard/finance/components/Gate';
import { ProductTable } from '@/dashboard/finance/components/Products';
import { getProducts } from '@/dashboard/finance/lib/data';
import { PRODUCT_DAYS } from '@/dashboard/finance/lib/options';


const marginOf = (d) => (d.cost != null && d.sales > 0 ? Math.round((1 - (d.cost * d.sold) / d.sales) * 100) : null);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };

const GROUPS = [
  ['star', 'Sells a lot, earns a lot', 'Keep these at the top of the menu', 'bg-[var(--color-base)] text-cream', 'text-blush'],
  ['plow', 'Sells a lot, earns less', 'Raise the price a little or cut the cost', 'bg-[#f0803c] text-[#2a0509]', 'text-[#3d1406]'],
  ['puzzle', 'Sells less, earns a lot', 'Feature it or add it to a deal', 'bg-[#272727] text-white', 'text-[#c9c9cf]'],
];

/** The screen itself, given who is signed in (ctx) and the address bar (sp). The page checks access first. */
export async function ProductsScreen({ ctx, sp }) {
  const days = PRODUCT_DAYS.includes(Number(sp.days)) ? Number(sp.days) : 30;
  const d = await getProducts(ctx.branch.branchId, days);
  const costed = d.dishes.filter((x) => marginOf(x) != null);
  const ms = median(costed.map((x) => x.sold)), mm = median(costed.map(marginOf));
  const group = (x) => { const hiS = x.sold >= ms, hiM = marginOf(x) >= mm; return hiS && hiM ? 'star' : hiS ? 'plow' : hiM ? 'puzzle' : null; };
  return (
    <>
      <TopBar title="Product performance" sub={`Last ${days} days`} who={ctx.who} newOrder={false}>
        <Period label={`${days} days`} options={PRODUCT_DAYS.map((n) => [`/dashboard/reports/products?days=${n}`, `Last ${n} days`, n === days])} />
        <Export name={`products-${days}-days`} rows={[['Dish', 'Sold', 'Sales', 'Cost of one', 'Margin %'], ...d.dishes.map((x) => [x.name, x.sold, x.sales, x.cost ?? '', marginOf(x) ?? ''])]} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {d.sample ? <SampleNote /> : null}
        <div className="grid gap-5 lg:grid-cols-3">
          {GROUPS.map(([k, title, tip, tone, soft]) => {
            const top = costed.filter((x) => group(x) === k).sort((a, b) => b.sales - a.sales).slice(0, 2);
            return (
              <section key={k} aria-label={title} className={`rounded-[12px] p-4 ${tone}`}>
                <div className="grid grid-cols-2 gap-2">
                  {[0, 1].map((i) => top[i]?.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img key={i} src={top[i].image} alt={top[i].name} className="h-24 w-full rounded-[8px] object-cover" />
                    : <span key={i} className="grid h-24 place-items-center rounded-[8px] bg-white/10 px-2 text-center text-xs opacity-80">{top[i]?.name ?? (costed.length ? 'No dish here' : 'Add costs below')}</span>)}
                </div>
                <h2 className="mt-3 text-lg font-bold">{title}</h2>
                <p className={`text-sm ${soft}`}>{top.length ? `${top.map((x) => x.name).join(' and ')}. ${tip}.` : tip}</p>
              </section>
            );
          })}
        </div>
        {d.dishes.length && costed.length < d.dishes.length ? <p className="rounded-[8px] bg-[#fff1d1] px-4 py-2.5 text-sm text-[#855300]">{d.dishes.length - costed.length} of {d.dishes.length} dishes have no cost yet, so they are left out of the three groups. Click Add cost in the table.</p> : null}
        <ProductTable dishes={d.dishes} canEdit />
      </div>
    </>
  );
}
