import axios from 'axios';

// The admin portal uses its OWN token key. (It is also a different origin/port from the shop,
// so browser storage is already separate; the distinct key makes that obvious.)
const http = axios.create({ baseURL: '/api' });
http.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('admin_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
// If the server says the session is invalid (expired token, demoted admin), drop it and return to the login screen.
http.interceptors.response.use((r) => r, (err) => {
  if (err.response?.status === 401 && localStorage.getItem('admin_token')) {
    localStorage.removeItem('admin_token'); localStorage.removeItem('admin_user');
    window.location.assign('/login');
  }
  return Promise.reject(err);
});
export default http;
