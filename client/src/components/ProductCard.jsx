import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import http from '../api/http';
import UrgencyTimer from './UrgencyTimer';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { Bag, Heart, Eye } from './Icons';

/**
 * PRODUCT CARD with hover actions.
 *
 * HOVER MECHANICS (pure CSS, no JS):
 *  - The outer <article> has Tailwind's `group` class. Children react to it with `group-hover:` and
 *    `group-focus-within:` (the latter makes the buttons appear for KEYBOARD users too).
 *  - On touch screens there is no hover, so the action bar is always visible below the `md` breakpoint (`max-md:`).
 *
 * COLOUR BLENDING (unchanged idea): a colour layer, cut to the saree's shape with `mask-image` and blended with
 * `mix-blend-mode: color`, keeps the fabric folds but swaps the hue. Needs transparent PNG/WebP product photos.
 */
export default function ProductCard({ product, isLoggedIn }) {
  const navigate = useNavigate();
  const { refresh } = useCart();
  const { ids, toggle } = useWishlist();
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const soldOut = product.stock === 0;
  const saved = ids.has(product._id);
  const goLogin = () => navigate('/login', { state: { from: '/shop' } });

  async function addToCart() {
    if (!isLoggedIn) return goLogin();   // guests browse freely but must log in to buy (server also enforces it)
    try {
      setBusy(true);
      await http.post('/cart', { productId: product._id, color: selected?.name });
      await refresh();
      setNote('Added to your cart');
      setTimeout(() => setNote(''), 2500);
    } catch (e) { setNote(e.response?.data?.message || 'Could not add. Try again.'); }
    finally { setBusy(false); }
  }
  async function heart() { if ((await toggle(product._id)) === null) goLogin(); }

  const action = 'flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium shadow-lg transition active:scale-95';

  return (
    <article className="group">
      <div className="relative isolate aspect-[3/4] overflow-hidden rounded-2xl bg-gradient-to-b from-blush via-white to-silk shadow-sm ring-1 ring-ink/5 transition duration-500 group-hover:shadow-2xl group-hover:shadow-kumkum/10">
        {/* Whole image area is a link to the detail page; buttons sit above it (z-20) */}
        <Link to={`/product/${product._id}`} aria-label={`View ${product.name}`} className="absolute inset-0 z-0">
          <div className="relative h-full w-full p-3 transition-transform duration-700 ease-out group-hover:scale-[1.06]">
            <img src={product.imageUrl} alt={`${product.name}${selected ? ` in ${selected.name}` : ''}`} loading="lazy" className="h-full w-full object-contain drop-shadow-xl" />
            {selected && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-3 transition-colors duration-300"
                   style={{ backgroundColor: selected.hex, mixBlendMode: 'color',
                            WebkitMaskImage: `url(${product.imageUrl})`, maskImage: `url(${product.imageUrl})`,
                            WebkitMaskSize: 'contain', maskSize: 'contain', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                            WebkitMaskPosition: 'center', maskPosition: 'center' }} />
            )}
          </div>
          {/* On hover, reveal the model wearing this saree (hidden while a colour swatch is being previewed) */}
          {product.modelImageUrl && !selected && (
            <img src={product.modelImageUrl} alt={`${product.name} worn by a model`} loading="lazy"
                 className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          )}
        </Link>

        {/* Top row: badges + wardrobe heart */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between">
          <div className="flex flex-col gap-1">
            {soldOut && <span className="rounded-full bg-ink px-3 py-1 text-xs text-white">Sold out</span>}
            {!soldOut && product.stock <= 5 && <span className="rounded-full bg-zari px-3 py-1 text-xs text-white">Only {product.stock} left</span>}
          </div>
          <button onClick={heart} aria-pressed={saved} aria-label={saved ? 'Remove from My Wardrobe' : 'Save to My Wardrobe'}
                  className={`pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow transition hover:scale-110 ${saved ? 'text-kumkum' : 'text-ink/60'}`}>
            <Heart filled={saved} className="h-5 w-5" />
          </button>
        </div>

        {/* HOVER ACTION BAR: slides up on hover/focus; always visible on touch screens */}
        <div className="absolute inset-x-3 bottom-3 z-20 flex gap-2 translate-y-3 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 max-md:translate-y-0 max-md:opacity-100">
          <button onClick={addToCart} disabled={soldOut || busy} className={`${action} flex-1 bg-white text-ink hover:bg-ink hover:text-white disabled:opacity-50`}><Bag className="h-4 w-4" /> {busy ? '…' : 'Add to cart'}</button>
          <Link to={`/product/${product._id}`} aria-label={`Quick look at ${product.name}`} className={`${action} bg-white text-ink hover:bg-ink hover:text-white`}><Eye className="h-4 w-4" /></Link>
        </div>
      </div>

      <div className="mt-3 space-y-1.5 px-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl font-semibold leading-tight"><Link to={`/product/${product._id}`} className="hover:text-kumkum">{product.name}</Link></h3>
          <p className="shrink-0 font-medium">₹{product.price.toLocaleString('en-IN')}</p>
        </div>
        <p className="text-xs uppercase tracking-wider text-ink/50">{product.material}</p>

        {product.colors?.length > 0 && (
          <div role="radiogroup" aria-label="Preview colour" className="flex items-center gap-2 pt-1">
            {product.colors.map((c) => (
              <button key={c.hex} role="radio" aria-checked={selected?.hex === c.hex} aria-label={c.name} title={c.name}
                      onClick={() => setSelected(selected?.hex === c.hex ? null : c)}
                      className={`h-6 w-6 rounded-full ring-offset-2 transition hover:scale-125 ${selected?.hex === c.hex ? 'ring-2 ring-ink' : 'ring-1 ring-ink/20'}`}
                      style={{ backgroundColor: c.hex }} />
            ))}
            {selected && <span className="text-xs text-ink/60">{selected.name}</span>}
          </div>
        )}
        <UrgencyTimer endsAt={product.saleEndsAt} />
        <p role="status" className="min-h-4 text-xs text-peacock">{note}</p>
      </div>

    </article>
  );
}
