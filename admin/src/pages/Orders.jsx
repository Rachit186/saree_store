import { useEffect, useState } from 'react';
import http from '../api/http';

const STAGES = ['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'];
const nice = (s) => s.replaceAll('_', ' ');
const inr = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
const payTone = { paid: 'bg-emerald-100 text-emerald-800', pending: 'bg-amber-100 text-amber-800', failed: 'bg-ink/10 text-ink/70', refunded: 'bg-blue-100 text-blue-800' };

/** Fulfilment board: move orders forward, add tracking, see payment state, refund, and spot orders that need attention. */
export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('');
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [error, setError] = useState('');
  const load = () => http.get('/admin/orders', { params: filter ? { status: filter } : {} }).then((r) => setOrders(r.data));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filter]);

  // Run an action, show any server message (e.g. "Payment has not been received yet") and refresh the list
  async function run(fn) {
    setError('');
    try { await fn(); } catch (e) { setError(e.response?.data?.message || 'Something went wrong.'); }
    load();
  }
  const update = (id, patch) => run(() => http.patch(`/admin/orders/${id}`, patch));
  const changeStatus = (o, status) => {
    if (status === 'cancelled' && !window.confirm(`Cancel order #${o._id.slice(-6).toUpperCase()}? Stock is returned${o.paymentStatus === 'paid' && o.paymentMethod === 'online' ? ' and the online payment is refunded automatically' : ''}. This cannot be undone.`)) return;
    update(o._id, { status });
  };
  const refund = (o) => window.confirm(`Refund ${inr(o.totalAmount)} to the customer for order #${o._id.slice(-6).toUpperCase()}?`) && run(() => http.post(`/admin/orders/${o._id}/refund`, {}));

  const shown = attentionOnly ? orders.filter((o) => o.needsAttention) : orders;
  const attention = orders.filter((o) => o.needsAttention).length;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl">Orders</h1>
        <div className="flex items-center gap-3 text-sm">
          {attention > 0 && <button onClick={() => setAttentionOnly(!attentionOnly)} className={`rounded-full px-4 py-2 ${attentionOnly ? 'bg-kumkum text-white' : 'bg-kumkum/10 text-kumkum'}`}>{attention} need attention</button>}
          <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-full border bg-white px-4 py-2">
            <option value="">All statuses</option>{STAGES.map((s) => <option key={s} value={s}>{nice(s)}</option>)}
          </select>
        </div>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-kumkum/10 p-3 text-sm text-kumkum">{error}</p>}

      <ul className="mt-4 space-y-4">
        {shown.map((o) => (
          <li key={o._id} className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ${o.needsAttention ? 'ring-2 ring-kumkum' : 'ring-ink/10'}`}>
            {o.needsAttention && <p className="mb-2 rounded-lg bg-kumkum/10 p-2 text-sm text-kumkum"><b>Needs attention:</b> a payment action failed (see history below). Check the Razorpay dashboard and fix manually.</p>}
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <b>#{o._id.slice(-6).toUpperCase()} · {o.channel === 'offline' ? 'in-store' : o.paymentMethod === 'cod' ? 'cash on delivery' : 'online'}</b>
              <span>{o.user?.name} · <b>{inr(o.totalAmount)}</b> · {new Date(o.createdAt).toLocaleDateString('en-IN')}</span>
            </div>
            <p className="mt-1 text-sm text-ink/60">{o.items.map((i) => `${i.quantity}× ${i.name}${i.color ? ` (${i.color})` : ''}`).join(', ')}</p>
            {o.channel === 'online' && (
              <>
                <p className="mt-1 text-sm text-ink/60">{o.shippingAddress?.line1}, {o.shippingAddress?.city}, {o.shippingAddress?.state} {o.shippingAddress?.pincode} · {o.shippingAddress?.phone}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <span className={`rounded-full px-3 py-1 text-xs font-medium ${payTone[o.paymentStatus]}`}>payment: {o.paymentStatus}</span>
                  <select aria-label="Status" value={o.status} disabled={o.status === 'cancelled'} onChange={(e) => changeStatus(o, e.target.value)} className="rounded border px-2 py-1 disabled:opacity-50">
                    {STAGES.map((s) => <option key={s} value={s}>{nice(s)}</option>)}
                  </select>
                  <TrackingForm order={o} onSave={(t) => update(o._id, t)} />
                  {o.paymentMethod === 'online' && o.paymentStatus === 'paid' && <button onClick={() => refund(o)} className="rounded border border-kumkum px-3 py-1 text-kumkum">Refund</button>}
                </div>
                <details className="mt-3 text-xs text-ink/60">
                  <summary className="cursor-pointer">History</summary>
                  <ul className="mt-1 space-y-0.5">{o.statusHistory.map((h, i) => <li key={i}>{new Date(h.at).toLocaleString('en-IN')} · {nice(h.status)}{h.note ? ` · ${h.note}` : ''}</li>)}</ul>
                </details>
              </>
            )}
          </li>
        ))}
        {shown.length === 0 && <li className="text-ink/60">No orders to show.</li>}
      </ul>
    </div>
  );
}

function TrackingForm({ order, onSave }) {
  const [courier, setCourier] = useState(order.tracking?.courier || '');
  const [trackingNumber, setTn] = useState(order.tracking?.trackingNumber || '');
  return (
    <>
      <input placeholder="Courier" aria-label="Courier" value={courier} onChange={(e) => setCourier(e.target.value)} className="w-28 rounded border px-2 py-1" />
      <input placeholder="Tracking no." aria-label="Tracking number" value={trackingNumber} onChange={(e) => setTn(e.target.value)} className="w-40 rounded border px-2 py-1" />
      <button onClick={() => onSave({ courier, trackingNumber })} className="rounded bg-ink px-3 py-1 text-white">Save tracking</button>
    </>
  );
}
