import { createContext, useContext, useState } from 'react';
import http from '../api/http';

/**
 * Context = app-wide state without "prop drilling". Any component can call useAuth().
 * We persist the token + user in localStorage so a page refresh keeps you logged in.
 * (Trade-off: localStorage is readable by injected scripts (XSS). httpOnly cookies are
 * safer; this is the simpler learning-friendly option.)
 */
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  });

  async function authenticate(path, payload) {
    const { data } = await http.post(`/auth/${path}`, payload);
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }

  const login = (email, password) => authenticate('login', { email, password });
  const register = (name, email, password) => authenticate('register', { name, email, password });
  // Used after the profile is edited so the header shows the new name
  const updateUser = (u) => { localStorage.setItem('user', JSON.stringify(u)); setUser(u); };
  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null); };

  return <AuthContext.Provider value={{ user, login, register, logout, updateUser }}>{children}</AuthContext.Provider>;
}
