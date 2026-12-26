import cron from 'node-cron';
import User from '../models/User.js';
import { sendMail } from '../services/mailer.js';

/**
 * Abandoned-cart recovery: hourly, email people whose cart sat idle for 24h+ (once per cart).
 * Without SMTP settings the email is only logged (see services/mailer.js).
 */
export default function startAbandonedCartJob() {
  cron.schedule('0 * * * *', async () => {
    const cutoff = new Date(Date.now() - 24 * 3600 * 1000);
    const users = await User.find({ 'cart.0': { $exists: true }, cartUpdatedAt: { $lte: cutoff }, abandonedEmailSentAt: null });
    const base = process.env.SITE_URL || process.env.CLIENT_URL || '';
    for (const u of users) {
      await sendMail({ to: u.email, subject: 'You left something in your cart', text: `Hi ${u.name},\n\nYou left ${u.cart.length} saree(s) in your cart. They are waiting for you:\n${base}/cart\n\nStock is limited, so do not wait too long.` });
      u.abandonedEmailSentAt = new Date();
      await u.save();
    }
  });
}
