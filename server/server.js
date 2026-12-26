import 'dotenv/config';
import connectDB from './config/db.js';
import { createApp } from './app.js';
import startAbandonedCartJob from './jobs/abandonedCart.js';
import startExpiryJob from './jobs/expireUnpaidOrders.js';

// Log (do not crash on) stray promise errors from background jobs; PM2 would restart us anyway, but this avoids downtime.
process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));

await connectDB();
startAbandonedCartJob();
startExpiryJob();
// On the live server set HOST=127.0.0.1 so only Caddy (on the same machine) can reach the API directly.
const port = process.env.PORT || 5000;
const args = process.env.HOST ? [port, process.env.HOST] : [port];
createApp().listen(...args, () => console.log(`API running on ${process.env.HOST || 'all interfaces'}:${port}`));
