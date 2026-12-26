import cron from 'node-cron';
import Order from '../models/Order.js';
import { cancelOrder, markPaid } from '../services/orders.js';
import { razorpayEnabled, fetchOrderPayments } from '../services/razorpay.js';

/**
 * Every 5 minutes: online orders still unpaid after their time window are cancelled and their stock released,
 * so abandoned checkouts cannot lock stock forever.
 * SAFETY: before cancelling we ask Razorpay if a payment actually succeeded (the webhook may just be late).
 */
export async function expireUnpaidOrders(now = new Date()) {
  const due = await Order.find({ paymentMethod: 'online', paymentStatus: 'pending', status: 'placed', expiresAt: { $lte: now } }).limit(50);
  let cancelled = 0;
  for (const order of due) {
    try {
      if (razorpayEnabled() && order.razorpay?.orderId) {
        const { items = [] } = await fetchOrderPayments(order.razorpay.orderId);
        const paid = items.find((p) => p.status === 'captured');
        if (paid) { await markPaid(order, paid.id); continue; }
      }
      await cancelOrder(order, { by: 'system', reason: 'Payment not completed in time' });
      cancelled += 1;
    } catch (e) { console.error('Expiry job error for order', String(order._id), e.message); }
  }
  return cancelled;
}

export default function startExpiryJob() {
  cron.schedule('*/5 * * * *', () => expireUnpaidOrders().catch((e) => console.error('Expiry job failed:', e.message)));
}
