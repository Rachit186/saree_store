import { NavLink, Outlet } from 'react-router-dom';
import { useAdmin } from '../context/AdminAuth';

const SHOP_URL = import.meta.env.VITE_SHOP_URL || 'http://localhost:5173';
const items = [
  ['/', 'Dashboard', '▦', true], ['/products', 'Products', '❖'], ['/orders', 'Orders', '☰'], ['/in-store', 'In-store sale', '◎'],
];

/** Sidebar layout. <Outlet /> renders whichever child route matched. */
export default function Layout() {
  const { admin, logout } = useAdmin();
  const link = ({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm transition ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`;
  return (
    <div className="min-h-screen md:flex">
      <aside className="flex flex-col gap-1 bg-gradient-to-b from-ink to-[#2a1330] p-4 md:sticky md:top-0 md:h-screen md:w-60">
        <div className="mb-4 flex items-center gap-3 px-2"><img src="/logo.png" alt="" width="40" height="40" className="h-10 w-10 rounded-full ring-2 ring-white/20" /><p className="font-display text-2xl leading-none text-white">AVR admin</p></div>
        <nav aria-label="Admin" className="flex gap-1 overflow-x-auto md:flex-col">
          {items.map(([to, label, icon, end]) => <NavLink key={to} to={to} end={end} className={link}><span aria-hidden="true">{icon}</span>{label}</NavLink>)}
        </nav>
        <div className="mt-auto hidden space-y-2 border-t border-white/10 pt-4 text-sm text-white/70 md:block">
          <a href={SHOP_URL} target="_blank" rel="noreferrer" className="block hover:text-white">View shop ↗</a>
          <p className="truncate">{admin?.email}</p>
          <button onClick={logout} className="text-white underline">Log out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-8">
        <div className="mb-4 flex justify-end gap-4 text-sm md:hidden"><a href={SHOP_URL} className="underline">Shop</a><button onClick={logout} className="underline">Log out</button></div>
        <Outlet />
      </main>
    </div>
  );
}
