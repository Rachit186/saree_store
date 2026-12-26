// ✏️ EDIT: your real shop details (shown in the footer, home page and map). Keep in sync with server/config/store.js.
export const STORE = {
  name: 'AVR Group',
  since: 1969,                 // from the logo ("Since 1969"). Edit if needed.
  address: 'RS Puram, Coimbatore, Tamil Nadu 641002',
  phone: '+91 98765 43210',
  email: 'hello@yourdomain.in',
  hours: 'Mon–Sat 10:00–20:30 · Sun 11:00–19:00',
};
// `output=embed` makes Google return an embeddable map (no API key). For an exact pin use Maps -> Share -> Embed.
export const MAP_SRC = `https://www.google.com/maps?q=${encodeURIComponent(STORE.address)}&output=embed`;
export const MAP_LINK = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(STORE.address)}`;
export const ADMIN_URL = import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174';
