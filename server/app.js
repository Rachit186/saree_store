import express from 'express';
// Express 4 does not catch errors thrown inside async handlers (one failed database call would crash the whole process).
// This import patches Express so those errors reach the error handler at the bottom of this file instead.
import 'express-async-errors';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import routes from './routes/index.js';
import { webhook } from './controllers/paymentController.js';
import { sitemap, robots } from './controllers/seoController.js';

/** Builds the Express app (no database connection, no listening) so tests can start it on any port. */
export function createApp() {
  const app = express();
  // We run behind Caddy (a reverse proxy). Without this, every visitor would look like 127.0.0.1 and rate limits would be shared.
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  const allowed = [process.env.CLIENT_URL, process.env.ADMIN_URL].filter(Boolean);
  app.use(cors({ origin: allowed }));

  // Razorpay webhook FIRST, with the RAW body (signature checking needs the exact bytes; express.json() would change them).
  app.post('/api/payments/webhook', express.raw({ type: '*/*', limit: '1mb' }), webhook);

  app.use(express.json({ limit: '1mb' }));

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  app.use('/assets', express.static(path.join(__dirname, 'public'), { maxAge: '7d' })); // demo images from the seed script
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.get('/sitemap.xml', sitemap);
  app.get('/robots.txt', robots);
  app.use('/api', routes);

  // Last stop for errors. Client mistakes (bad JSON, wrong file type, file too large) get a 400 with their message;
  // anything else is logged for you and shown to the visitor as a generic message (never leak internals).
  app.use((err, _req, res, _next) => {
    if (err.name === 'MulterError' || err.type === 'entity.parse.failed' || err.message === 'Images only') return res.status(400).json({ message: err.message });
    console.error('Unhandled error:', err);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  });
  return app;
}
