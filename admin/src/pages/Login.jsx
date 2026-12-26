import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAdmin } from '../context/AdminAuth';

export default function Login() {
  const { admin, login } = useAdmin();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (admin) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { await login(form.email, form.password); navigate('/', { replace: true }); }
    catch (err) { setError(err.response?.data?.message || 'Could not reach the server. Is it running on port 5000?'); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-ink via-[#2a1330] to-kumkum/80 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl bg-white p-8 shadow-2xl">
        <div className="text-center">
          <img src="/logo.png" alt="" width="64" height="64" className="mx-auto mb-3 h-16 w-16 rounded-full shadow ring-1 ring-ink/10" />
          <h1 className="font-display text-4xl">Store admin</h1>
          <p className="text-sm text-ink/60">Authorised staff only</p>
        </div>
        <input required type="email" placeholder="Admin email" aria-label="Admin email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-xl border px-4 py-3" />
        <input required type="password" placeholder="Password" aria-label="Password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-xl border px-4 py-3" />
        {error && <p role="alert" className="text-sm text-kumkum">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-ink py-3 font-medium text-white disabled:opacity-50">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
  );
}
