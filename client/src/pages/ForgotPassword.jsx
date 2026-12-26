import { useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http';
import Seo from '../components/Seo';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true);
    try { setDone((await http.post('/auth/forgot', { email })).data.message); } catch { setDone('Something went wrong. Please try again.'); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-4">
      <Seo title="Forgot password | AVR Group" description="Reset your password." />
      <h1 className="font-display text-5xl">Forgot password</h1>
      <p className="text-sm text-ink/60">Enter your email and we will send you a link to choose a new password.</p>
      <input required type="email" autoComplete="email" placeholder="Email" aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-ink/15 px-4 py-3 outline-none focus:border-kumkum" />
      {done && <p role="status" className="rounded-xl bg-blush p-3 text-sm">{done}</p>}
      <button disabled={busy} className="w-full rounded-full bg-kumkum py-3 font-medium text-white disabled:opacity-50">Send reset link</button>
      <Link to="/login" className="block text-center text-sm underline">Back to log in</Link>
    </form>
  );
}
