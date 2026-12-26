import { createContext, useContext, useState } from 'react';
import http from '../api/http';

const Ctx = createContext(null);
export const useAdmin = () => useContext(Ctx);

export function AdminAuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => { try { return JSON.parse(localStorage.getItem('admin_user')); } catch { return null; } });

  // POST /auth/admin/login only succeeds for users whose role is "admin" (checked on the SERVER).
  async function login(email, password) {
    const { data } = await http.post('/auth/admin/login', { email, password });
    localStorage.setItem('admin_token', data.token);
    localStorage.setItem('admin_user', JSON.stringify(data.user));
    setAdmin(data.user);
  }
  function logout() { localStorage.removeItem('admin_token'); localStorage.removeItem('admin_user'); setAdmin(null); }

  return <Ctx.Provider value={{ admin, login, logout }}>{children}</Ctx.Provider>;
}
