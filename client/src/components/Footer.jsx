import { Link } from 'react-router-dom';
import { STORE, MAP_SRC, MAP_LINK } from '../config/store';
import { Pin } from './Icons';

export default function Footer() {
  return (
    <footer className="paisley relative mt-24 bg-gradient-to-b from-maroon to-[#2a0a16] text-white/80">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-3"><img src="/logo.png" alt="" width="48" height="48" className="h-12 w-12 rounded-full ring-2 ring-white/30" /><div><h2 className="font-display text-3xl leading-none text-white">{STORE.name}</h2><p className="mt-1 text-[10px] uppercase tracking-[0.35em] text-gold">Since {STORE.since}</p></div></div>
          <p className="mt-3 flex gap-2 text-sm"><Pin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />{STORE.address}</p>
          <p className="mt-2 text-sm"><a href={`tel:${STORE.phone.replace(/\s/g, '')}`} className="hover:text-white">{STORE.phone}</a></p>
          <p className="text-sm"><a href={`mailto:${STORE.email}`} className="hover:text-white">{STORE.email}</a></p>
          <p className="mt-2 text-xs text-white/60">{STORE.hours}</p>
        </div>
        <nav aria-label="Shop links">
          <h3 className="font-medium text-gold">Shop</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/shop?material=Silk" className="hover:text-white">Silk sarees</Link></li>
            <li><Link to="/shop?material=Cotton" className="hover:text-white">Cotton sarees</Link></li>
            <li><Link to="/shop?occasion=Wedding" className="hover:text-white">Wedding</Link></li>
            <li><Link to="/wardrobe" className="hover:text-white">My Wardrobe</Link></li>
          </ul>
        </nav>
        <nav aria-label="Policies">
          <h3 className="font-medium text-gold">Policies</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/policies/shipping" className="hover:text-white">Shipping</Link></li>
            <li><Link to="/policies/returns" className="hover:text-white">Cancellation &amp; returns</Link></li>
            <li><Link to="/policies/privacy" className="hover:text-white">Privacy</Link></li>
            <li><Link to="/policies/terms" className="hover:text-white">Terms &amp; conditions</Link></li>
            <li><Link to="/about" className="hover:text-white">About us</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact us</Link></li>
          </ul>
        </nav>
        <div>
          <h3 className="font-medium text-gold">Visit our store</h3>
          <iframe title={`Map showing ${STORE.name}`} src={MAP_SRC} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="mt-3 h-40 w-full rounded-xl border-0 grayscale-[30%]" />
          <a href={MAP_LINK} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-gold underline">Get directions</a>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © {new Date().getFullYear()} {STORE.name} · Payments processed securely by Razorpay · Model photographs on this site may be AI-generated.
      </div>
    </footer>
  );
}
