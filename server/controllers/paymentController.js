import mongoose from 'mongoose';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { razorpayEnabled, verifyPaymentSignature, verifyWebhookSignature, toPaise } from '../services/razorpay.js';
import { markPaid } from '../services/orders.js';
import { shippingConfig } from '../services/orderRules.js';
import { sendOrderEmail } from '../services/mailer.js';

// GET /api/payments/config (public): tells the checkout page which payment options exist
export const getConfig = (_req, res) => res.json({
  online: razorpayEnabled(),
  cod: process.env.COD_ENABLED !== 'false',
  shipping: shippingConfig(),
});

async function notifyPaid(order) {
  const user = await User.findById(order.user).select('name email');
  if (user) sendOrderEmail(user, order, 'placed');
}

/**
 * POST /api/payments/verify (customer, after paying in the Razorpay window)
 * body: { orderId (OUR id), razorpay_order_id, razorpay_payment_id, razorpay_signature }
 */
export async function verifyPayment(req, res) {
  const { orderId, razorpay_order_id: gwOrder, razorpay_payment_id: gwPayment, razorpay_signature: signature } = req.body;
  if (!mongoose.isValidObjectId(orderId)) return res.status(404).json({ message: 'Order not found.' });
  const order = await Order.findOne({ _id: orderId, user: req.user._id });
  if (!order || order.razorpay?.orderId !== gwOrder) return res.status(404).json({ message: 'Order not found.' });
  if (!verifyPaymentSignature({ orderId: gwOrder, paymentId: gwPayment, signature })) {
    return res.status(400).json({ message: 'Payment could not be verified. If money was deducted, it will be refunded automatically.' });
  }
  const { order: updated, changed } = await markPaid(order, gwPayment);
  if (changed) notifyPaid(updated);
  res.json(updated);
}

/**
 * POST /api/payments/webhook (called by Razorpay's servers, NOT by browsers)
 * Mounted with express.raw() so we can verify the signature over the exact bytes Razorpay sent.
 * Reply 200 for anything we understand or deliberately ignore; Razorpay retries on errors.
 */
export async function webhook(req, res) {
  const signature = req.headers['x-razorpay-signature'];
  if (!Buffer.isBuffer(req.body) || !verifyWebhookSignature(req.body, signature)) return res.status(400).send('Invalid signature');
  let event;
  try { event = JSON.parse(req.body.toString('utf8')); } catch { return res.status(400).send('Bad JSON'); }

  try {
    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      const payment = event.payload?.payment?.entity;
      const gwOrder = payment?.order_id || event.payload?.order?.entity?.id;
      const order = gwOrder ? await Order.findOne({ 'razorpay.orderId': gwOrder }) : null;
      if (!order) console.warn('Webhook for unknown Razorpay order', gwOrder);
      // Only accept it if the paid amount equals what we asked for.
      else if (payment?.status === 'captured' && payment.amount === toPaise(order.totalAmount)) {
        const { order: updated, changed } = await markPaid(order, payment.id);
        if (changed) notifyPaid(updated);
      } else console.warn('Webhook amount/status mismatch for order', String(order._id));
    }
    // payment.failed: nothing to do. The customer can retry until the order expires.
    res.json({ ok: true });
  } catch (e) {
    console.error('Webhook processing error:', e.message);
    res.status(500).send('Error'); // Razorpay will retry
  }
}
