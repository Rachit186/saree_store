import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import http from '../api/http';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import Seo from '../components/Seo';
import { payWithRazorpay } from '../utils/razorpay';

// Same rule as the server (server/services/orderRules.js). The SERVER recalculates it; this only shows the customer the figure.
const shippingFor = (subtotal, c = {}) => (!c.fee ? 0 : c.freeAbove > 0 && subtotal >= c.freeAbove ? 0 : c.fee);
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const EMPTY = { line1: '', city: '', state: '', pincode: '', phone: '' };

/**
 * Checkout. Flow for online payment:
 *  1. POST /orders  -> server reserves stock, prices the order from the database, creates a Razorpay order
 *  2. Razorpay window opens -> customer pays
 *  3. POST /payments/verify -> server checks Razorpay's signature and marks the order paid
 * Cash on delivery skips steps 2 and 3.
 */
export default function Checkout() {
  const { items, total, loaded, refresh } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [cfg, setCfg] = useState(null);
  const [method, setMethod] = useState('online');
  const [addr, setAddr] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    http.get('/payments/config').then(({ data }) => { setCfg(data); setMethod(data.online ? 'online' : 'cod'); }).catch(() => setError('Could not load payment options. Please refresh.'));
    // Pre-fill the address from the customer's last order
    http.get('/orders/mine').then(({ data }) => { if (data[0]?.shippingAddress) setAddr({ ...EMPTY, ...data[0].shippingAddress }); }).catch(() => {});
  }, []);

  // Empty cart -> back to the cart page (done in an effect, never during render)
  useEffect(() => { if (cfg && loaded && items.length === 0 && !busy) navigate('/cart'); }, [cfg, loaded, items.length, busy, navigate]);

  const set = (k) => (e) => setAddr({ ...addr, [k]: e.target.value });
  const shipping = shippingFor(total, cfg?.shipping);
  const grand = total + shipping;
  const neither = cfg && !cfg.online && !cfg.cod;

  async function placeOrder(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      // Only IDs, colours and quantities go up. The server looks up the real prices.
      const { data } = await http.post('/orders', { paymentMethod: method, shippingAddress: addr, items: items.map((l) => ({ productId: l.product._id, quantity: l.quantity, color: l.color })) });
      await refresh();
      const go = (q = '') => navigate(`/order/${data.order._id}${q}`);
      if (!data.payment) return go('?placed=1');
      await payWithRazorpay({ order: data.order, payment: data.payment, onPaid: () => go('?paid=1'), onDismiss: () => go(), onFail: setError });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not place the order.');
      refresh(); // stock may have changed: show the latest cart
      setBusy(false);
    }
  }

  const input = 'w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-kumkum focus:ring-2 focus:ring-kumkum/20';
  const option = (m) => `flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${method === m ? 'border-kumkum bg-blush/50 ring-1 ring-kumkum' : 'border-ink/15 hover:border-kumkum/50'}`;

  return (
    <>
      <Seo title="Checkout | AVR Group" description="Enter your delivery details and pay securely." />
      <h1 className="font-display text-5xl">Checkout</h1>
      <form onSubmit={placeOrder} className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-8">
          <section aria-labelledby="addr">
            <h2 id="addr" className="font-display text-3xl">Delivery address</h2>
            <p className="text-sm text-ink/60">Delivering to {user?.name}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <input required placeholder="House no., street, area" aria-label="Address" autoComplete="street-address" value={addr.line1} onChange={set('line1')} className={`${input} sm:col-span-2`} />
              <input required placeholder="City" aria-label="City" autoComplete="address-level2" value={addr.city} onChange={set('city')} className={input} />
              <input required placeholder="State" aria-label="State" autoComplete="address-level1" value={addr.state} onChange={set('state')} className={input} />
              <input required inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" title="6-digit PIN code" placeholder="PIN code" aria-label="PIN code" autoComplete="postal-code" value={addr.pincode} onChange={set('pincode')} className={input} />
              <input required inputMode="tel" placeholder="Mobile number" aria-label="Mobile number" autoComplete="tel" value={addr.phone} onChange={set('phone')} className={input} />
            </div>
          </section>

          <section aria-labelledby="pay">
            <h2 id="pay" className="font-display text-3xl">Payment</h2>
            {neither && <p className="mt-2 rounded-xl bg-kumkum/10 p-3 text-sm text-kumkum">No payment method is available right now. Please contact the shop.</p>}
            <div className="mt-3 grid gap-3">
              {cfg?.online && (
                <label className={option('online')}>
                  <input type="radio" name="pm" className="mt-1" checked={method === 'online'} onChange={() => setMethod('online')} />
                  <span><b className="block">Pay online</b><span className="text-sm text-ink/60">UPI, cards, net banking and wallets, securely through Razorpay. We never see or store your card details.</span></span>
                </label>
              )}
              {cfg?.cod && (
                <label className={option('cod')}>
                  <input type="radio" name="pm" className="mt-1" checked={method === 'cod'} onChange={() => setMethod('cod')} />
                  <span><b className="block">Cash on delivery</b><span className="text-sm text-ink/60">Pay in cash when the parcel arrives.</span></span>
                </label>
              )}
            </div>
          </section>
        </div>

        <aside className="h-fit rounded-3xl bg-white p-6 shadow-sm ring-1 ring-ink/10 lg:sticky lg:top-28" aria-label="Order summary">
          <h2 className="font-display text-3xl">Summary</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {items.map((l) => (
              <li key={`${l.product._id}-${l.color}`} className="flex justify-between gap-3">
                <span>{l.quantity} × {l.product.name}{l.color ? ` (${l.color})` : ''}</span><span>{inr(l.product.price * l.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t border-ink/10 pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(total)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd>{shipping ? inr(shipping) : 'Free'}</dd></div>
            <div className="flex justify-between pt-2 text-lg font-semibold"><dt>Total</dt><dd>{inr(grand)}</dd></div>
          </dl>
          {error && <p role="alert" className="mt-3 text-sm text-kumkum">{error}</p>}
          <button disabled={busy || !cfg || neither} className="mt-4 w-full rounded-full bg-kumkum py-3.5 font-medium text-white shadow-lg shadow-kumkum/25 transition hover:bg-maroon disabled:opacity-50">
            {busy ? 'Please wait…' : method === 'online' ? `Pay ${inr(grand)}` : 'Place order'}
          </button>
          <p className="mt-3 text-xs text-ink/50">By placing your order you agree to our <Link to="/policies/terms" className="underline">terms</Link> and <Link to="/policies/returns" className="underline">returns policy</Link>.</p>
        </aside>
      </form>
    </>
  );
}
