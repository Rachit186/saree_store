import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The dev proxy forwards /api/* to Express, so the browser sees ONE origin
// (no CORS headaches while developing) and the frontend never hardcodes a port.
export default defineConfig({
  plugins: [react()],
  // Built files go in /static, because /assets/* is reserved for the API's demo images (Caddy forwards it to Node).
  build: { assetsDir: 'static' },
  server: { port: 5173, proxy: { '/api': 'http://localhost:5000', '/assets': 'http://localhost:5000' } },
});
