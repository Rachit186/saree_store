import { useState } from 'react';
import http from '../api/http';
import Seo from '../components/Seo';
import { useAuth } from '../context/AuthContext';

export default function Account() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState({ profile: '', password: '' });
  const input = 'w-full rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none focus:border-kumkum focus:ring-2 focus:ring-kumkum/20';
  const say = (k, v) => setMsg((m) => ({ ...m, [k]: v }));

  async function saveProfile(e) {
    e.preventDefault();
    try { const { data } = await http.put('/auth/profile', { name }); updateUser({ ...user, name: data.name }); say('profile', 'Saved.'); }
    catch (err) { say('profile', err.response?.data?.message || 'Could not save.'); }
  }
  async function savePassword(e) {
    e.preventDefault();
    try { await http.put('/auth/password', pw); setPw({ currentPassword: '', newPassword: '' }); say('password', 'Password updated.'); }
    catch (err) { say('password', err.response?.data?.message || 'Could not update the password.'); }
  }

  return (
    <div className="mx-auto max-w-xl space-y-10">
      <Seo title="My account | AVR Group" description="Update your profile and password." />
      <h1 className="font-display text-5xl">My account</h1>
      <form onSubmit={saveProfile} className="space-y-3 rounded-3xl bg-white p-6 ring-1 ring-ink/10">
        <h2 className="font-display text-3xl">Profile</h2>
        <p className="text-sm text-ink/60">{user.email}</p>
        <input required aria-label="Name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
        <button className="rounded-full bg-ink px-6 py-2.5 text-white">Save</button>
        <p role="status" className="text-sm text-peacock">{msg.profile}</p>
      </form>
      <form onSubmit={savePassword} className="space-y-3 rounded-3xl bg-white p-6 ring-1 ring-ink/10">
        <h2 className="font-display text-3xl">Change password</h2>
        <input required type="password" autoComplete="current-password" placeholder="Current password" aria-label="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className={input} />
        <input required type="password" minLength={8} autoComplete="new-password" placeholder="New password (8+ characters)" aria-label="New password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className={input} />
        <button className="rounded-full bg-ink px-6 py-2.5 text-white">Update password</button>
        <p role="status" className="text-sm text-peacock">{msg.password}</p>
      </form>
    </div>
  );
}
