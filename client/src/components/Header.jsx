import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import AnnouncementBar from './AnnouncementBar';
import { Bag, Heart, Menu, Close } from './Icons';
import { ADMIN_URL, STORE } from '../config/store';

// React Router's NavLink ignores the ?query part, so /shop?material=Silk and /shop would ALL look active.
// This small component compares the full URL itself.
function NavItem({ to, children }) {
  const { pathname, search } = useLocation();
  const [path, query] = to.split('?');
  const active = query ? pathname === path && search.includes(query) : pathname === path && !/material|occasion/.test(search);
  return (
    <Link to={to} aria-current={active ? 'page' : undefined}
          className={`relative py-1 text-sm transition after:absolute after:-bottom-0.5 after:left-0 after:h-px after:bg-kumkum after:transition-all ${active ? 'text-kumkum after:w-full' : 'text-ink/75 after:w-0 hover:text-ink hover:after:w-full'}`}>{children}</Link>
  );
}

export default function Header() {
  const { user, logout } = useAuth();
  const { count } = useCart();
  const { ids } = useWishlist();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll(); window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const icon = 'relative rounded-full p-2 text-ink/80 transition hover:bg-ink/5 hover:text-kumkum';
  const badge = 'absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-kumkum px-1 text-[10px] text-white';

  return (
    <>
      <AnnouncementBar />
      <header className={`sticky top-0 z-40 transition-shadow ${scrolled ? 'glass shadow-md' : 'bg-silk'}`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-3" aria-label={`${STORE.name}, home`}>
            <img src="/logo.png" alt="" width="44" height="44" className="h-11 w-11 rounded-full shadow ring-1 ring-ink/10" />
            <span className="leading-none">
              <span className="block whitespace-nowrap font-display text-2xl font-semibold sm:text-3xl">AVR Group </span>
              <span className="block text-[10px] uppercase tracking-[0.35em] text-ink/50">Since {STORE.since}</span>
            </span>
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
            <NavItem to="/shop">All sarees</NavItem>
            <NavItem to="/shop?material=Silk">Silk</NavItem>
            <NavItem to="/shop?material=Cotton">Cotton</NavItem>
            <NavItem to="/shop?occasion=Wedding">Wedding</NavItem>
            <NavItem to="/shop?occasion=Party">Party</NavItem>
          </nav>

          <div className="flex items-center gap-1">
            <Link to="/wardrobe" className={icon} aria-label={`My Wardrobe, ${ids.size} saved`}><Heart className="h-5 w-5" />{ids.size > 0 && <span className={badge}>{ids.size}</span>}</Link>
            <Link to="/cart" className={icon} aria-label={`Cart, ${count} items`}><Bag className="h-5 w-5" />{count > 0 && <span className={badge}>{count}</span>}</Link>
            {user ? (
              <div className="ml-2 hidden items-center gap-3 text-sm lg:flex">
                <Link to="/orders" className="text-ink/75 hover:text-kumkum">Orders</Link>
                <Link to="/account" className="text-ink/75 hover:text-kumkum">Account</Link>
                {user.role === 'admin' && <a href={ADMIN_URL} target="_blank" rel="noreferrer" className="rounded-full bg-ink px-3 py-1 text-xs text-white">Admin ↗</a>}
                <button onClick={logout} className="text-ink/60 hover:text-ink">Log out</button>
              </div>
            ) : (
              <Link to="/login" className="ml-2 hidden rounded-full bg-ink px-5 py-2 text-sm text-white transition hover:bg-kumkum lg:block">Log in</Link>
            )}
            <button className="rounded-full p-2 lg:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <Close className="h-6 w-6" /> : <Menu className="h-6 w-6" />}</button>
          </div>
        </div>

        {open && (
          <nav aria-label="Mobile" className="animate-fade-in grid gap-1 border-t border-ink/10 bg-white px-4 pb-4 lg:hidden" onClick={() => setOpen(false)}>
            {[['/shop', 'All sarees'], ['/shop?material=Silk', 'Silk'], ['/shop?material=Cotton', 'Cotton'], ['/shop?occasion=Wedding', 'Wedding'], ['/shop?occasion=Party', 'Party'], ['/wardrobe', 'My Wardrobe']].map(([to, label]) => (
              <Link key={to} to={to} className="rounded-lg px-2 py-2.5 hover:bg-blush">{label}</Link>
            ))}
            {user && <Link to="/orders" className="rounded-lg px-2 py-2.5 hover:bg-blush">My orders</Link>}
            {user && <Link to="/account" className="rounded-lg px-2 py-2.5 hover:bg-blush">My account</Link>}
            {user?.role === 'admin' && <a href={ADMIN_URL} className="rounded-lg px-2 py-2.5 hover:bg-blush">Admin portal ↗</a>}
            {user ? <button onClick={logout} className="rounded-lg px-2 py-2.5 text-left hover:bg-blush">Log out</button> : <Link to="/login" className="mt-1 rounded-full bg-ink py-2.5 text-center text-white">Log in</Link>}
          </nav>
        )}
      </header>
    </>
  );
}
