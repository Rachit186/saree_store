import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http';
import Seo from '../components/Seo';
import { payBadge } from './OrderDetail';

export default function MyOrders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { http.get('/orders/mine').then((r) => setOrders(r.data)); }, []);
  return (
    <>
      <Seo title="My orders | AVR Group" description="Track your saree orders." />
      <h1 className="font-display text-5xl">My orders</h1>
      {orders?.length === 0 && <p className="mt-6 text-ink/60">You have not placed an order yet. <Link to="/shop" className="underline">Browse sarees</Link></p>}
      <ul className="mt-6 space-y-4">
        {orders?.map((o) => {
          const [badge, cls] = payBadge(o);
          return (
            <li key={o._id}>
              <Link to={`/order/${o._id}`} className="block rounded-2xl bg-white p-5 ring-1 ring-ink/10 transition hover:shadow-lg hover:ring-kumkum/30">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <b>Order #{String(o._id).slice(-6).toUpperCase()}</b>
                  <span className="flex items-center gap-2"><span className={`rounded-full px-3 py-1 text-xs font-medium ${cls}`}>{badge}</span><span className="text-ink/60">{o.status.replaceAll('_', ' ')}</span></span>
                </div>
                <p className="mt-1 text-sm text-ink/60">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</p>
                <p className="mt-2 text-sm">{new Date(o.createdAt).toLocaleDateString('en-IN')} · <b>₹{o.totalAmount.toLocaleString('en-IN')}</b> · View details →</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
