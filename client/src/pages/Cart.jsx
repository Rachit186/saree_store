import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import Seo from '../components/Seo';

export default function Cart() {
  const { items, total, setQuantity } = useCart();
  return (
    <>
      <Seo title="Your cart | AVR Group" description="Review the sarees in your cart." />
      <h1 className="font-display text-4xl">Your cart</h1>
      {items.length === 0 ? (
        <p className="mt-6">Your cart is empty. <Link to="/shop" className="underline">Find a saree</Link></p>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_20rem]">
          <ul className="divide-y divide-ink/10">
            {items.map((l) => (
              <li key={`${l.product._id}-${l.color}`} className="flex gap-4 py-4">
                <img src={l.product.imageUrl} alt="" className="h-28 w-20 rounded bg-silk object-contain" />
                <div className="flex-1">
                  <Link to={`/product/${l.product._id}`} className="font-medium">{l.product.name}</Link>
                  {l.color && <p className="text-sm text-ink/60">Colour: {l.color}</p>}
                  <p className="text-sm">₹{l.product.price.toLocaleString('en-IN')}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <button aria-label="Decrease quantity" onClick={() => setQuantity(l, l.quantity - 1)} className="h-7 w-7 rounded border">−</button>
                    <span aria-live="polite">{l.quantity}</span>
                    <button aria-label="Increase quantity" onClick={() => setQuantity(l, l.quantity + 1).catch(() => alert('No more stock available.'))} className="h-7 w-7 rounded border">+</button>
                    <button onClick={() => setQuantity(l, 0)} className="ml-4 text-sm text-kumkum underline">Remove</button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <aside className="h-fit rounded-2xl bg-white p-5 ring-1 ring-ink/10">
            <p className="flex justify-between text-lg"><span>Total</span><b>₹{total.toLocaleString('en-IN')}</b></p>
            <p className="mt-1 text-xs text-ink/50">Shipping and payment options are shown at checkout.</p>
            <Link to="/checkout" className="mt-4 block rounded-full bg-kumkum py-2.5 text-center text-white">Checkout</Link>
          </aside>
        </div>
      )}
    </>
  );
}
