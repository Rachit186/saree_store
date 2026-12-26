import { useEffect, useState } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from 'recharts';
import http from '../api/http';

const inr = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** TallyPrime-style overview: one request to /admin/analytics feeds every widget. */
export default function AdminDashboard() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { http.get('/admin/analytics').then((r) => setD(r.data)).catch((e) => setErr(e.response?.data?.message || 'Could not load the dashboard. Is the server running?')); }, []);
  if (err) return <p role="alert" className="rounded-xl bg-kumkum/10 p-4 text-kumkum">{err}</p>;
  if (!d) return <p>Loading…</p>;

  const revenue30 = d.daily.reduce((s, x) => s + x.revenue, 0);
  const orders30 = d.daily.reduce((s, x) => s + x.orders, 0);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Revenue (30 days)" value={inr(revenue30)} />
        <Stat label="Orders (30 days)" value={orders30} />
        <Stat label="Low-stock items" value={d.lowStock.length} warn={d.lowStock.length > 0} />
      </div>

      <section className="rounded-2xl bg-white p-5 ring-1 ring-ink/10" aria-label="Daily sales">
        <h2 className="mb-3 font-medium">Daily sales (online + in-store)</h2>
        {/* ResponsiveContainer needs a parent with a fixed height, hence h-72 */}
        <div className="h-72">
          <ResponsiveContainer>
            <LineChart data={d.daily}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${v / 1000}k`} />
              <Tooltip formatter={(v, n) => (n === 'revenue' ? inr(v) : v)} />
              <Line type="monotone" dataKey="revenue" stroke="#A81F3D" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-ink/10" aria-label="Best sellers">
          <h2 className="mb-3 font-medium">Best sellers (units)</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={d.bestSellers} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="units" fill="#1B2433" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-ink/10" aria-label="Top customers">
          <h2 className="mb-3 font-medium">Regular and top customers</h2>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-ink/60"><th>Customer</th><th>Orders</th><th className="text-right">Spent</th></tr></thead>
            <tbody>{d.topCustomers.map((c) => (
              <tr key={c._id} className="border-t border-ink/10"><td className="py-2">{c.name}<br /><span className="text-xs text-ink/50">{c.email}</span></td><td>{c.orders}</td><td className="text-right">{inr(c.spent)}</td></tr>
            ))}</tbody>
          </table>
        </section>
      </div>

      <section className="rounded-2xl bg-white p-5 ring-1 ring-ink/10" aria-label="Low stock alerts">
        <h2 className="mb-3 font-medium">Low-inventory alerts (5 or fewer)</h2>
        {d.lowStock.length === 0 ? <p className="text-sm text-ink/60">All products are well stocked.</p> : (
          <ul className="grid gap-2 sm:grid-cols-2">{d.lowStock.map((p) => (
            <li key={p._id} className="flex justify-between rounded border border-kumkum/30 bg-kumkum/5 px-3 py-2 text-sm"><span>{p.name}</span><b>{p.stock} left</b></li>
          ))}</ul>
        )}
      </section>
    </div>
  );
}

const Stat = ({ label, value, warn }) => (
  <div className="rounded-2xl bg-white p-5 ring-1 ring-ink/10">
    <p className="text-sm text-ink/60">{label}</p>
    <p className={`mt-1 text-3xl font-semibold ${warn ? 'text-kumkum' : ''}`}>{value}</p>
  </div>
);
