import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import http from '../api/http';
import Seo from '../components/Seo';
import ProductCard from '../components/ProductCard';
import { CardSkeleton } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';

const MATERIALS = ['Silk', 'Cotton', 'Georgette', 'Chiffon', 'Linen', 'Banarasi'];
const OCCASIONS = ['Wedding', 'Festive', 'Party', 'Casual'];
const SORTS = [['newest', 'Newest'], ['popular', 'Best selling'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']];

/**
 * All filters live in the URL (?material=Silk&occasion=Wedding&sort=popular) so pages are shareable,
 * the back button works, and header links like /shop?material=Silk need no extra code.
 */
export default function Shop() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);

  const materials = params.get('material')?.split(',').filter(Boolean) || [];
  const occasion = params.get('occasion') || '';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const inStock = params.get('inStock') === 'true';
  const q = params.get('q') || '';
  const sort = params.get('sort') || 'newest';

  function update(key, value) {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next, { replace: true });
    setPage(1);
  }
  const toggleMaterial = (m) => update('material', (materials.includes(m) ? materials.filter((x) => x !== m) : [...materials, m]).join(','));

  useEffect(() => {
    let cancelled = false; // ignore stale responses if filters changed mid-request
    setLoading(true);
    http.get('/products', { params: { material: materials.join(',') || undefined, occasion: occasion || undefined, minPrice: minPrice || undefined, maxPrice: maxPrice || undefined, q: q || undefined, inStock: inStock || undefined, sort, page } })
      .then(({ data }) => { if (cancelled) return; setProducts((prev) => (page === 1 ? data : [...prev, ...data])); setMore(data.length === 12); })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
    // eslint-disable-next-line
  }, [params, page]);

  const pill = (on) => `rounded-full border px-4 py-1.5 text-sm transition ${on ? 'border-kumkum bg-kumkum text-white shadow' : 'border-ink/15 bg-white hover:border-kumkum hover:text-kumkum'}`;
  const activeCount = materials.length + (occasion ? 1 : 0) + (minPrice || maxPrice ? 1 : 0) + (inStock ? 1 : 0) + (q ? 1 : 0);

  return (
    <>
      <Seo title="Shop Sarees | Silk, Cotton, Banarasi | AVR Group" description="Filter sarees by material, occasion, price and availability. Preview colours and try them on." />
      <section className="paisley full-bleed -mt-8 overflow-hidden bg-gradient-to-r from-maroon to-kumkum py-12 text-white md:rounded-b-[2rem]">
        <div className="relative mx-auto max-w-7xl px-4">
          <p className="text-xs uppercase tracking-[0.3em] text-gold">The collection</p>
          <h1 className="font-display text-5xl md:text-6xl">{occasion || materials.join(' & ') || 'All'} sarees</h1>
          <input type="search" placeholder="Search sarees, e.g. green silk" aria-label="Search sarees" value={q} onChange={(e) => update('q', e.target.value)} className="mt-5 w-full max-w-md rounded-full border-0 px-5 py-3 text-ink shadow-lg" />
        </div>
      </section>

      <div className="mt-8 space-y-4" aria-label="Filters">
        <div className="flex flex-wrap items-center gap-2"><span className="mr-1 text-xs uppercase tracking-widest text-ink/50">Material</span>
          {MATERIALS.map((m) => <button key={m} aria-pressed={materials.includes(m)} onClick={() => toggleMaterial(m)} className={pill(materials.includes(m))}>{m}</button>)}</div>
        <div className="flex flex-wrap items-center gap-2"><span className="mr-1 text-xs uppercase tracking-widest text-ink/50">Occasion</span>
          {OCCASIONS.map((o) => <button key={o} aria-pressed={occasion === o} onClick={() => update('occasion', occasion === o ? '' : o)} className={pill(occasion === o)}>{o}</button>)}</div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-xs uppercase tracking-widest text-ink/50">Price ₹</span>
          <input type="number" min="0" placeholder="Min" aria-label="Minimum price" value={minPrice} onChange={(e) => update('minPrice', e.target.value)} className="w-24 rounded-full border border-ink/15 px-4 py-1.5" />
          <input type="number" min="0" placeholder="Max" aria-label="Maximum price" value={maxPrice} onChange={(e) => update('maxPrice', e.target.value)} className="w-24 rounded-full border border-ink/15 px-4 py-1.5" />
          <button aria-pressed={inStock} onClick={() => update('inStock', inStock ? '' : 'true')} className={pill(inStock)}>In stock only</button>
          <label className="ml-auto flex items-center gap-2"><span className="text-xs uppercase tracking-widest text-ink/50">Sort</span>
            <select value={sort} onChange={(e) => update('sort', e.target.value)} className="rounded-full border border-ink/15 bg-white px-4 py-1.5">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          {activeCount > 0 && <button onClick={() => { setParams({}); setPage(1); }} className="text-kumkum underline">Clear all</button>}
        </div>
      </div>

      <section className="mt-8" aria-live="polite">
        {!loading && products.length === 0 && (
          <div className="rounded-3xl bg-blush p-12 text-center"><p className="font-display text-3xl">No sarees match these filters</p><p className="mt-2 text-ink/60">Try widening the price range, or ask Meera to find something for you.</p>
            <button onClick={() => window.dispatchEvent(new CustomEvent('open-chat'))} className="mt-5 rounded-full bg-kumkum px-6 py-2.5 text-white">Ask Meera</button></div>
        )}
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3 xl:grid-cols-4 lg:gap-x-6">
          {products.map((p) => <ProductCard key={p._id} product={p} isLoggedIn={!!user} />)}
          {loading && Array.from({ length: page === 1 ? 8 : 4 }, (_, i) => <CardSkeleton key={`s${i}`} />)}
        </div>
        {more && !loading && <button onClick={() => setPage(page + 1)} className="mx-auto mt-12 block rounded-full border border-ink px-10 py-3 transition hover:bg-ink hover:text-white">Show more</button>}
      </section>
    </>
  );
}
