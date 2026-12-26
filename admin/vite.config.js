import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The ADMIN PORTAL is its own website on its own port (5174), started in its own terminal by `npm run dev`.
// strictPort: fail loudly if 5174 is taken instead of silently moving to another port
// (the server's CORS allow-list expects exactly ADMIN_URL).
export default defineConfig({
  plugins: [react()],
  // Built files go in /static, because /assets/* is reserved for the API's demo images (Caddy forwards it to Node).
  build: { assetsDir: 'static' },
  server: { port: 5174, strictPort: true, proxy: { '/api': 'http://localhost:5000', '/assets': 'http://localhost:5000' } },
});
