import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import http from '../api/http';
import Seo from '../components/Seo';
import { payWithRazorpay } from '../utils/razorpay';

const STEPS = ['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
const label = (s) => s.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export const payBadge = (o) => {
  if (o.status === 'cancelled' && o.paymentStatus !== 'refunded') return ['Cancelled', 'bg-ink/10 text-ink/70'];
  if (o.paymentStatus === 'paid') return ['Paid', 'bg-emerald-100 text-emerald-800'];
  if (o.paymentStatus === 'refunded') return ['Refunded', 'bg-blue-100 text-blue-800'];
  if (o.paymentMethod === 'cod') return ['Pay on delivery', 'bg-zari/15 text-zari'];
  return ['Awaiting payment', 'bg-kumkum/10 text-kumkum'];
};

export default function OrderDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0); // seconds left to pay

  const load = () => http.get(`/orders/${id}`).then((r) => setOrder(r.data)).catch(() => setNote('We could not find this order.'));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  // Countdown for unpaid online orders (after this the order is cancelled and stock released)
  useEffect(() => {
    if (!order?.expiresAt || order.paymentStatus === 'paid') return;
    const tick = () => setLeft(Math.max(0, Math.floor((new Date(order.expiresAt) - Date.now()) / 1000)));
    tick(); const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [order]);

  if (!order) return <p className="py-10 text-center">{note || 'Loading…'}</p>;

  const awaiting = order.paymentMethod === 'online' && order.paymentStatus === 'pending' && order.status === 'placed' && left > 0;
  const [badge, badgeCls] = payBadge(order);
  const step = STEPS.indexOf(order.status);
  const code = String(order._id).slice(-6).toUpperCase();

  async function payNow() {
    setBusy(true); setNote('');
    try {
      const { data } = await http.post(`/orders/${id}/pay`);
      await payWithRazorpay({ order, payment: data.payment, onPaid: () => { setNote('Payment received. Thank you!'); load(); }, onDismiss: load, onFail: setNote });
    } catch (e) { setNote(e.response?.data?.message || 'Could not start the payment.'); load(); }
    finally { setBusy(false); }
  }
  async function cancel() {
    const refundText = order.paymentStatus === 'paid' ? ' Your payment will be refunded.' : '';
    if (!window.confirm(`Cancel order #${code}?${refundText}`)) return;
    setBusy(true); setNote('');
    try { const { data } = await http.post(`/orders/${id}/cancel`, {}); setOrder(data); setNote(data.paymentStatus === 'refunded' ? 'Order cancelled. Your refund has been started; it usually reaches your account in a few working days, depending on your bank.' : 'Order cancelled.'); }
    catch (e) { setNote(e.response?.data?.message || 'Could not cancel.'); }
    finally { setBusy(false); }
  }

  const banner = params.get('paid') ? 'Payment received. Thank you! Your order is confirmed.' : params.get('placed') ? 'Thank you! Your order is placed. Please pay the amount in cash when it arrives.' : '';

  return (
    <>
      <Seo title={`Order #${code} | AVR Group`} description="Your order details." />
      <Link to="/orders" className="text-sm text-ink/60 hover:text-kumkum">← All orders</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3"><h1 className="font-display text-5xl">Order #{code}</h1><span className={`rounded-full px-3 py-1 text-xs font-medium ${badgeCls}`}>{badge}</span></div>
      <p className="text-sm text-ink/60">Placed on {new Date(order.createdAt).toLocaleString('en-IN')}</p>
      {banner && <p role="status" className="mt-4 rounded-2xl bg-emerald-50 p-4 text-emerald-800">{banner}</p>}
      {note && <p role="status" className="mt-4 rounded-2xl bg-blush p-4 text-sm">{note}</p>}

      {awaiting && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-kumkum/10 p-4">
          <p className="text-sm"><b>Payment pending.</b> Complete it within <b>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</b> or the order will be cancelled.</p>
          <button disabled={busy} onClick={payNow} className="rounded-full bg-kumkum px-6 py-2.5 text-white disabled:opacity-50">Pay {inr(order.totalAmount)} now</button>
        </div>
      )}

      {order.status === 'cancelled' ? <p className="mt-6 text-kumkum">This order was cancelled{order.cancelReason ? `: ${order.cancelReason}` : '.'}</p> : (
        <ol className="mt-8 grid grid-cols-5 gap-1 text-center text-xs" aria-label="Order progress">
          {STEPS.map((s, i) => (<li key={s}><div className={`mx-auto mb-1 h-2 rounded-full ${i <= step ? 'bg-kumkum' : 'bg-ink/10'}`} /><span className={i <= step ? 'font-medium' : 'text-ink/40'}>{label(s)}</span></li>))}
        </ol>
      )}
      {order.tracking?.trackingNumber && <p className="mt-4 text-sm">Courier: {order.tracking.courier || 'n/a'} · Tracking number: <b>{order.tracking.trackingNumber}</b></p>}

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-ink/10" aria-label="Items">
          <h2 className="font-display text-2xl">Items</h2>
          <ul className="mt-2 space-y-1 text-sm">{order.items.map((i, k) => <li key={k} className="flex justify-between gap-3"><span>{i.quantity} × {i.name}{i.color ? ` (${i.color})` : ''}</span><span>{inr(i.unitPrice * i.quantity)}</span></li>)}</ul>
          <dl className="mt-3 space-y-1 border-t border-ink/10 pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(order.subtotal ?? order.totalAmount)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shippingFee ? inr(order.shippingFee) : 'Free'}</dd></div>
            <div className="flex justify-between font-semibold"><dt>Total ({order.paymentMethod === 'cod' ? 'cash on delivery' : 'online'})</dt><dd>{inr(order.totalAmount)}</dd></div>
          </dl>
        </section>
        <section className="rounded-2xl bg-white p-5 ring-1 ring-ink/10" aria-label="Delivery address">
          <h2 className="font-display text-2xl">Delivery address</h2>
          <p className="mt-2 text-sm text-ink/70">{order.shippingAddress?.line1}<br />{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.pincode}<br />Mobile: {order.shippingAddress?.phone}</p>
        </section>
      </div>

      {order.status === 'placed' && (
        <p className="mt-6"><button onClick={cancel} disabled={busy} className="text-sm text-kumkum underline disabled:opacity-50">Cancel this order</button>
          <span className="ml-2 text-xs text-ink/50">Possible until the shop starts packing it.</span></p>
      )}
      <p className="mt-8 text-sm text-ink/60">Questions? <Link to="/contact" className="underline">Contact us</Link> and mention order #{code}.</p>
    </>
  );
}
