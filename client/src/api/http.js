import axios from 'axios';

// One configured axios instance. The interceptor attaches the JWT to EVERY request,
// so components never touch tokens directly (single responsibility).
const http = axios.create({ baseURL: '/api' });
http.interceptors.request.use((cfg) => {
  const token = localStorage.getItem('token'); // simple; for stricter security use httpOnly cookies
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
export default http;
