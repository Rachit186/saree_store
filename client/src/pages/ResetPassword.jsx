import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import http from '../api/http';
import Seo from '../components/Seo';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);
  async function submit(e) {
    e.preventDefault();
    try { setMsg((await http.post('/auth/reset', { token: params.get('token'), password })).data.message); setOk(true); }
    catch (err) { setMsg(err.response?.data?.message || 'Something went wrong.'); }
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-md space-y-4">
      <Seo title="Choose a new password | AVR Group" description="Set a new password." />
      <h1 className="font-display text-5xl">New password</h1>
      {!ok && <input required type="password" minLength={8} autoComplete="new-password" placeholder="New password (8+ characters)" aria-label="New password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-ink/15 px-4 py-3 outline-none focus:border-kumkum" />}
      {msg && <p role="status" className="rounded-xl bg-blush p-3 text-sm">{msg}</p>}
      {!ok && <button className="w-full rounded-full bg-kumkum py-3 font-medium text-white">Save new password</button>}
      <Link to="/login" className="block text-center text-sm underline">{ok ? 'Log in' : 'Back to log in'}</Link>
    </form>
  );
}
