export const metadata = {
  title: { default: 'RestoraOS', template: '%s | RestoraOS' },
  description: 'Run tables, orders, kitchen and team from one place.',
  robots: { index: false, follow: false },
};
export const viewport = { themeColor: '#4a0a10' };

/** Everything under /dashboard: the RestoraOS staff app. Own colours and font, separate from the website. */
export default function DashboardLayout({ children }) {
  return <div className="dash fixed inset-0 z-[60] overflow-y-auto bg-dash-maroon">{children}</div>;
}
