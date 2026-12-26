import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Seo from '../components/Seo';
import AIImage from '../components/AIImage';

/** One page for both login and register, with a decorative image panel on large screens. */
export default function AuthPage({ mode }) {
  const isLogin = mode === 'login';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from || '/';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      isLogin ? await login(form.email, form.password) : await register(form.name, form.email, form.password);
      navigate(from, { replace: true });
    } catch (err) { setError(err.response?.data?.message || 'Something went wrong.'); }
    finally { setBusy(false); }
  }
  const input = 'w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none transition focus:border-kumkum focus:ring-2 focus:ring-kumkum/20';

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[2rem] bg-white shadow-2xl ring-1 ring-ink/5 lg:grid-cols-2">
      <Seo title={`${isLogin ? 'Log in' : 'Create account'} | AVR Group`} description="Access your cart, wardrobe and orders." />
      <AIImage name="hero-2" alt="" tone="emerald" saree={2} className="hidden min-h-[30rem] lg:block" />
      <form onSubmit={submit} className="space-y-4 p-8 md:p-12">
        <h1 className="font-display text-5xl">{isLogin ? 'Welcome back' : 'Join us'}</h1>
        <p className="text-sm text-ink/60">{isLogin ? 'Log in to see your cart, wardrobe and orders.' : 'Create an account to save sarees and order.'}</p>
        {!isLogin && <input required placeholder="Full name" aria-label="Full name" value={form.name} onChange={set('name')} className={input} />}
        <input required type="email" placeholder="Email" aria-label="Email" value={form.email} onChange={set('email')} className={input} autoComplete="email" />
        <input required type="password" minLength={8} placeholder="Password (8+ characters)" aria-label="Password" value={form.password} onChange={set('password')} className={input} autoComplete={isLogin ? 'current-password' : 'new-password'} />
        {isLogin && <Link to="/forgot-password" className="block text-right text-sm text-kumkum underline">Forgot password?</Link>}
        {error && <p role="alert" className="text-sm text-kumkum">{error}</p>}
        <button disabled={busy} className="w-full rounded-full bg-kumkum py-3.5 font-medium text-white shadow-lg shadow-kumkum/25 transition hover:bg-maroon disabled:opacity-50">{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
        <p className="text-sm text-ink/60">{isLogin ? <>New here? <Link className="text-kumkum underline" to="/register" state={{ from }}>Create an account</Link></> : <>Already registered? <Link className="text-kumkum underline" to="/login" state={{ from }}>Log in</Link></>}</p>
      </form>
    </div>
  );
}
