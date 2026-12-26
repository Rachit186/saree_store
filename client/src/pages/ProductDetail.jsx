import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import http from '../api/http';
import Seo from '../components/Seo';
import ColorBlendImage from '../components/ColorBlendImage';
import UrgencyTimer from '../components/UrgencyTimer';
import ProductCard from '../components/ProductCard';
import { Bag, Heart } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { refresh } = useCart();
  const { ids, toggle } = useWishlist();
  const navigate = useNavigate();
  const [p, setP] = useState(null);
  const [related, setRelated] = useState([]);
  const [color, setColor] = useState(null);
  const [note, setNote] = useState('');
  const [view, setView] = useState('saree'); // 'saree' = the saree photo (with colour preview) | 'model' = worn by a model

  useEffect(() => {
    setP(null); setColor(null); setNote(''); setView('saree');
    http.get(`/products/${id}`).then((r) => setP(r.data)).catch(() => navigate('/shop'));
    http.get(`/products/${id}/related`).then((r) => setRelated(r.data)).catch(() => {});
    window.scrollTo(0, 0);
  }, [id, navigate]);

  if (!p) return <div className="grid gap-10 md:grid-cols-2"><div className="skeleton aspect-[3/4] rounded-3xl" /><div className="space-y-4"><div className="skeleton h-12 w-2/3 rounded" /><div className="skeleton h-8 w-1/4 rounded" /><div className="skeleton h-32 rounded" /></div></div>;

  const needLogin = () => navigate('/login', { state: { from: `/product/${id}` } });
  async function addToCart() {
    if (!user) return needLogin();
    try { await http.post('/cart', { productId: p._id, color: color?.name }); await refresh(); setNote('Added to your cart.'); }
    catch (e) { setNote(e.response?.data?.message || 'Could not add to cart.'); }
  }
  async function saveToWardrobe() {
    const saved = await toggle(p._id);
    if (saved === null) return needLogin();
    setNote(saved ? 'Saved to My Wardrobe.' : 'Removed from My Wardrobe.');
  }

  const jsonLd = { '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.imageUrl, description: p.description,
    offers: { '@type': 'Offer', priceCurrency: 'INR', price: p.price, availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' } };

  return (
    <>
      <Seo title={`${p.name} | ${p.material} Saree | AVR Group`} description={(p.description || '').slice(0, 155)} image={p.imageUrl} jsonLd={jsonLd} />
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink/50"><Link to="/shop" className="hover:text-kumkum">Shop</Link> / <Link to={`/shop?material=${p.material}`} className="hover:text-kumkum">{p.material}</Link> / <span className="text-ink">{p.name}</span></nav>
      <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
        <div className="relative md:sticky md:top-28 md:self-start">
          <div className="paisley relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-blush via-white to-silk p-6 shadow-xl ring-1 ring-ink/5">
            {view === 'model' && p.modelImageUrl
              ? <img src={p.modelImageUrl} alt={`${p.name} worn by a model`} className="aspect-[3/4] w-full rounded-2xl object-cover shadow-xl" />
              : <ColorBlendImage src={p.imageUrl} alt={p.name} hex={color?.hex} className="aspect-[3/4] drop-shadow-2xl" />}
          </div>
          {p.modelImageUrl && (
            <div className="mt-3">
              <div className="flex gap-3" role="group" aria-label="Choose photo">
                {[['saree', 'Saree', p.imageUrl, 'object-contain p-1'], ['model', 'On model', p.modelImageUrl, 'object-cover']].map(([v, label, src, cls]) => (
                  <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`overflow-hidden rounded-xl bg-blush text-left text-xs ring-2 transition ${view === v ? 'ring-kumkum' : 'ring-transparent hover:ring-ink/20'}`}>
                    <img src={src} alt="" className={`h-20 w-16 ${cls}`} /><span className="block px-2 py-1">{label}</span>
                  </button>
                ))}
              </div>
              {view === 'model' && <p className="mt-2 text-xs text-ink/50">{p.modelImageAI ? 'AI-generated model photo, for illustration.' : 'Model photo.'} The real saree colour may vary slightly. Use the Saree view to preview colour options.</p>}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-kumkum">{p.material}{p.occasion ? ` · ${p.occasion}` : ''}</p>
            <h1 className="mt-1 font-display text-5xl leading-tight">{p.name}</h1>
            <p className="mt-3 text-3xl">₹{p.price.toLocaleString('en-IN')}</p>
          </div>
          <UrgencyTimer endsAt={p.saleEndsAt} stock={p.stock} />
          <p className="leading-relaxed text-ink/70">{p.description}</p>

          {p.colors?.length > 0 && (
            <div>
              <p className="mb-3 text-sm font-medium">Colour: <span className="text-ink/60">{color?.name || 'Original'}</span></p>
              <div role="radiogroup" aria-label="Choose colour" className="flex flex-wrap gap-3">
                {p.colors.map((c) => (
                  <button key={c.hex} role="radio" aria-checked={color?.hex === c.hex} aria-label={c.name} title={c.name} onClick={() => { setColor(color?.hex === c.hex ? null : c); setView('saree'); }}
                          className={`h-11 w-11 rounded-full ring-offset-2 transition hover:scale-110 ${color?.hex === c.hex ? 'ring-2 ring-ink' : 'ring-1 ring-ink/20'}`} style={{ backgroundColor: c.hex }} />
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button onClick={addToCart} disabled={p.stock === 0} className="flex items-center gap-2 rounded-full bg-kumkum px-9 py-4 font-medium text-white shadow-xl shadow-kumkum/25 transition hover:-translate-y-0.5 hover:bg-maroon disabled:opacity-40"><Bag className="h-5 w-5" /> {p.stock === 0 ? 'Sold out' : 'Add to cart'}</button>
            <button onClick={saveToWardrobe} aria-pressed={ids.has(p._id)} className={`flex items-center gap-2 rounded-full border px-6 py-4 transition ${ids.has(p._id) ? 'border-kumkum text-kumkum' : 'border-ink/25 hover:border-kumkum'}`}><Heart filled={ids.has(p._id)} className="h-5 w-5" /> {ids.has(p._id) ? 'Saved' : 'Save'}</button>
          </div>
          <p role="status" className="min-h-5 text-sm text-peacock">{note}</p>

          <div className="divide-y divide-ink/10 rounded-2xl bg-white ring-1 ring-ink/5">
            {[['Shipping', 'Orders are packed within 2 working days. Delivery usually takes 3 to 7 days across India.'], ['Returns & exchange', 'Unworn sarees with tags can be exchanged within 7 days of delivery.'], ['Visit the store', 'Come and see this saree in person. Ask Meera for our address and timings.']].map(([t, d]) => (
              <details key={t} className="group p-4"><summary className="cursor-pointer list-none font-medium after:float-right after:content-['+'] group-open:after:content-['–']">{t}</summary><p className="mt-2 text-sm text-ink/65">{d}</p></details>
            ))}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24" aria-labelledby="rel">
          <h2 id="rel" className="font-display text-4xl">Pairs well with</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">{related.map((r) => <ProductCard key={r._id} product={r} isLoggedIn={!!user} />)}</div>
        </section>
      )}
    </>
  );
}
