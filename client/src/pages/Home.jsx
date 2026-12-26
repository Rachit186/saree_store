import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http';
import Seo from '../components/Seo';
import Reveal from '../components/Reveal';
import AIImage from '../components/AIImage';
import ProductCard from '../components/ProductCard';
import UrgencyTimer from '../components/UrgencyTimer';
import { CardSkeleton } from '../components/Skeleton';
import { Sparkle, Pin, Bag } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { STORE, MAP_LINK } from '../config/store';

const openChat = (message) => window.dispatchEvent(new CustomEvent('open-chat', { detail: { message } }));

const CATEGORIES = [
  { to: '/shop?material=Silk', label: 'Silk', sub: 'Rich zari, timeless drape', img: 'cat-silk', tone: 'maroon', saree: 1 },
  { to: '/shop?material=Cotton', label: 'Cotton', sub: 'Light, breathable, everyday', img: 'cat-cotton', tone: 'gold', saree: 4 },
  { to: '/shop?occasion=Wedding', label: 'Wedding', sub: 'For the biggest days', img: 'cat-wedding', tone: 'emerald', saree: 2 },
  { to: '/shop?occasion=Party', label: 'Party', sub: 'Flowing, festive, fun', img: 'cat-party', tone: 'rose', saree: 5 },
];
const STEPS = [
  ['01', 'Pick a colour', 'Tap a swatch and watch the saree change colour right on the page.'],
  ['02', 'Ask Meera', 'Tell our AI stylist your occasion and budget, and get matching sarees in seconds.'],
  ['03', 'Order or visit', 'Pay securely online or on delivery, or come feel the fabric in our store.'],
];

export default function Home() {
  const { user } = useAuth();
  const [best, setBest] = useState(null);
  const [offer, setOffer] = useState(null);

  useEffect(() => {
    http.get('/products', { params: { sort: 'popular', limit: 4 } }).then((r) => setBest(r.data)).catch(() => setBest([]));
    // Find one product with a live offer countdown for the spotlight banner.
    http.get('/products', { params: { limit: 24 } }).then((r) => setOffer(r.data.find((p) => p.saleEndsAt && new Date(p.saleEndsAt) > Date.now() && p.stock > 0) || null)).catch(() => {});
  }, []);

  return (
    <div className="-mt-8">
      <Seo title={`Sarees Online | ${STORE.name}`} description="Shop silk, cotton and designer sarees. See every colour, chat with our AI stylist, and pay securely online or on delivery." />

      {/* ============ HERO ============ */}
      <section className="full-bleed overflow-hidden rounded-b-[2.5rem] bg-gradient-to-br from-blush via-silk to-white">
        <div className="paisley absolute inset-0 opacity-40" aria-hidden="true" />
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-kumkum/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
          <div>
            <p className="animate-fade-up text-xs font-medium uppercase tracking-[0.3em] text-kumkum">Silk · Cotton · Banarasi · Georgette</p>
            <h1 className="animate-fade-up mt-4 font-display text-5xl font-semibold leading-[1.05] [animation-delay:120ms] md:text-7xl">
              Find the saree that <span className="text-gold-grad italic">feels like you</span>
            </h1>
            <p className="animate-fade-up mt-5 max-w-lg text-lg text-ink/70 [animation-delay:240ms]">See every saree in every colour, ask Meera, our AI stylist, for the perfect match, and pay securely by UPI, card or on delivery.</p>
            <div className="animate-fade-up mt-8 flex flex-wrap gap-3 [animation-delay:360ms]">
              <Link to="/shop" className="rounded-full bg-kumkum px-8 py-3.5 font-medium text-white shadow-xl shadow-kumkum/30 transition hover:-translate-y-0.5 hover:bg-maroon">Shop the collection</Link>
              <button onClick={() => openChat()} className="flex items-center gap-2 rounded-full border border-ink/25 bg-white/70 px-7 py-3.5 font-medium backdrop-blur transition hover:border-kumkum hover:text-kumkum"><Sparkle className="h-5 w-5" /> Ask Meera</button>
            </div>
            <ul className="animate-fade-up mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-ink/70 [animation-delay:480ms]">
              <li className="flex items-center gap-2"><Bag className="h-5 w-5 text-kumkum" /> UPI, cards &amp; cash on delivery</li>
              <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-gradient-to-br from-kumkum via-zari to-peacock" /> Preview any colour</li>
              <li className="flex items-center gap-2"><Sparkle className="h-5 w-5 text-kumkum" /> AI stylist in English, தமிழ், हिन्दी</li>
            </ul>
          </div>

          {/* Arch collage: AI model photos (hero-1..3) with illustrated fallbacks */}
          <div className="relative mx-auto grid w-full max-w-xl grid-cols-3 items-end gap-3 sm:gap-4">
            <AIImage name="hero-2" alt="Model wearing an emerald silk saree" tone="emerald" saree={2} className="arch aspect-[3/5] animate-float-slow shadow-2xl [animation-delay:.8s]" />
            <AIImage name="hero-1" alt="Model wearing a maroon Kanjivaram saree" tone="maroon" saree={1} className="arch aspect-[3/6] animate-float shadow-2xl" />
            <AIImage name="hero-3" alt="Model wearing an indigo silk saree" tone="indigo" saree={3} className="arch aspect-[3/5] animate-float-slow shadow-2xl [animation-delay:1.6s]" />
            <div className="absolute -left-2 bottom-10 animate-float rounded-2xl bg-white px-4 py-3 text-sm shadow-xl ring-1 ring-ink/5 sm:-left-8"><span className="mb-0.5 flex items-center gap-1.5 font-medium"><Sparkle className="h-4 w-4 text-kumkum" /> Colour preview</span><span className="text-xs text-ink/60">Tap a swatch on any saree</span></div>
          </div>
        </div>
      </section>

      {/* ============ CATEGORIES ============ */}
      <section className="pt-20" aria-labelledby="cats">
        <Reveal><p className="text-xs uppercase tracking-[0.3em] text-kumkum">Shop by style</p><h2 id="cats" className="font-display text-4xl md:text-5xl">Find your <span className="text-gold-grad italic">moment</span></h2></Reveal>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {CATEGORIES.map((c, i) => (
            <Reveal key={c.label} delay={i * 90}>
              <Link to={c.to} className="group relative block aspect-[3/4] overflow-hidden rounded-3xl shadow-md">
                <AIImage name={c.img} alt={`${c.label} sarees`} tone={c.tone} saree={c.saree} className="h-full w-full" imgClassName="transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <h3 className="font-display text-3xl">{c.label}</h3>
                  <p className="text-xs text-white/80">{c.sub}</p>
                  <span className="mt-2 inline-block translate-y-2 text-xs opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">Explore →</span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ============ BEST SELLERS ============ */}
      <section className="pt-24" aria-labelledby="best">
        <Reveal className="flex items-end justify-between gap-4">
          <div><p className="text-xs uppercase tracking-[0.3em] text-kumkum">Customer favourites</p><h2 id="best" className="font-display text-4xl md:text-5xl">Best sellers</h2></div>
          <Link to="/shop" className="text-sm underline">View all</Link>
        </Reveal>
        <p className="mt-2 text-sm text-ink/60">Hover a saree to preview colours or add it to your cart.</p>
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4 lg:gap-x-6">
          {best === null ? Array.from({ length: 4 }, (_, i) => <CardSkeleton key={i} />) : best.map((p, i) => <Reveal key={p._id} delay={i * 90}><ProductCard product={p} isLoggedIn={!!user} /></Reveal>)}
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section className="mt-24" aria-labelledby="how">
        <div className="rounded-[2rem] bg-gradient-to-br from-blush to-white p-8 ring-1 ring-ink/5 md:p-14">
          <Reveal><p className="text-xs uppercase tracking-[0.3em] text-kumkum">Shop with confidence</p><h2 id="how" className="font-display text-4xl md:text-5xl">See it before you buy it</h2></Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {STEPS.map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 120}>
                <div className="h-full rounded-2xl bg-white p-6 shadow-sm ring-1 ring-ink/5 transition hover:-translate-y-1 hover:shadow-xl">
                  <span className="font-display text-5xl text-gold-grad">{n}</span>
                  <h3 className="mt-2 font-display text-2xl">{t}</h3>
                  <p className="mt-1 text-sm text-ink/65">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ OFFER SPOTLIGHT (only if a product has a live countdown) ============ */}
      {offer && (
        <section className="mt-24" aria-label="Limited offer">
          <Reveal>
            <div className="paisley relative grid items-center gap-6 overflow-hidden rounded-[2rem] bg-gradient-to-r from-maroon to-kumkum p-8 text-white md:grid-cols-[1fr_auto] md:p-12">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-gold">Limited-time pick</p>
                <h2 className="mt-2 font-display text-4xl md:text-5xl">{offer.name}</h2>
                <div className="mt-4 [&_span]:!bg-white/15 [&_span]:!text-white"><UrgencyTimer endsAt={offer.saleEndsAt} stock={offer.stock} /></div>
                <Link to={`/product/${offer._id}`} className="mt-6 inline-block rounded-full bg-white px-8 py-3 font-medium text-maroon transition hover:bg-gold">View saree · ₹{offer.price.toLocaleString('en-IN')}</Link>
              </div>
              <img src={offer.imageUrl} alt={offer.name} className="mx-auto h-56 w-auto animate-float drop-shadow-2xl md:h-72" />
            </div>
          </Reveal>
        </section>
      )}

      {/* ============ MEET MEERA ============ */}
      <section className="mt-24 grid items-center gap-10 lg:grid-cols-2" aria-labelledby="meera">
        <Reveal>
          <p className="text-xs uppercase tracking-[0.3em] text-kumkum">AI stylist</p>
          <h2 id="meera" className="font-display text-4xl md:text-5xl">Meet Meera, <span className="text-gold-grad italic">your personal stylist</span></h2>
          <p className="mt-4 max-w-md text-ink/70">Describe what you need in plain words. Meera finds matching sarees from our real collection, suggests what suits the occasion, and answers questions about the shop.</p>
          <button onClick={() => openChat('Show me a red silk wedding saree under 8000')} className="mt-6 flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-white transition hover:bg-kumkum"><Sparkle className="h-5 w-5" /> Start a chat</button>
        </Reveal>
        <Reveal delay={150}>
          <div className="space-y-3 rounded-3xl bg-white p-6 shadow-xl ring-1 ring-ink/5">
            <p className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-ink px-4 py-2.5 text-sm text-white">I need a light saree for a summer wedding</p>
            <p className="w-fit max-w-[85%] rounded-2xl rounded-bl-sm bg-blush px-4 py-2.5 text-sm">Lightweight georgette or chiffon in soft pastels will keep you comfortable and festive. Here are some options.</p>
            <div className="flex gap-2">{['Show lighter colours', 'Under ₹3000', 'What blouse suits it?'].map((c) => <button key={c} onClick={() => openChat(c)} className="rounded-full border border-kumkum/30 px-3 py-1.5 text-xs text-kumkum hover:bg-kumkum hover:text-white">{c}</button>)}</div>
          </div>
        </Reveal>
      </section>

      {/* ============ VISIT US ============ */}
      <section className="mt-24" aria-labelledby="visit">
        <div className="grid overflow-hidden rounded-[2rem] bg-white shadow-xl ring-1 ring-ink/5 md:grid-cols-2">
          <AIImage name="store" alt="Inside our saree store" tone="gold" saree={4} className="min-h-64" />
          <div className="p-8 md:p-12">
            <p className="text-xs uppercase tracking-[0.3em] text-kumkum">Visit us</p>
            <h2 id="visit" className="font-display text-4xl md:text-5xl">Feel the fabric</h2>
            <p className="mt-4 flex gap-2 text-ink/70"><Pin className="mt-1 h-5 w-5 shrink-0 text-kumkum" />{STORE.address}</p>
            <p className="mt-2 text-sm text-ink/60">{STORE.hours}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={MAP_LINK} target="_blank" rel="noreferrer" className="rounded-full bg-kumkum px-7 py-3 text-white hover:bg-maroon">Get directions</a>
              <a href={`tel:${STORE.phone.replace(/\s/g, '')}`} className="rounded-full border border-ink/25 px-7 py-3 hover:border-kumkum hover:text-kumkum">{STORE.phone}</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
