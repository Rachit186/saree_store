import Razorpay from 'razorpay';
import crypto from 'crypto';

/**
 * Everything that talks to Razorpay lives here.
 *
 * HOW A RAZORPAY PAYMENT WORKS (read this once):
 *  1. Our server creates an "order" at Razorpay for the exact amount (in PAISE: Rs 1 = 100 paise). We never trust the amount from the browser.
 *  2. The browser opens Razorpay's payment window using that order id. The customer pays by UPI / card / netbanking.
 *  3. On success the browser receives { order_id, payment_id, signature }. The signature is an HMAC that only Razorpay and
 *     our server (which knows the key secret) can compute. We recompute it: if it matches, the payment is genuine.
 *  4. SEPARATELY, Razorpay calls our webhook ("payment.captured"). This covers customers who pay and then close the tab before step 3.
 *  Both paths end in markPaid(), which is safe to run twice.
 */
export const razorpayEnabled = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

let client = null;
export function getClient() {
  if (!client) client = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  return client;
}
export const __setClient = (c) => { client = c; }; // test hook: lets automated tests use a fake Razorpay

export const toPaise = (rupees) => Math.round(Number(rupees) * 100); // round: 1999.99 * 100 = 199899.00000000003 in floating point

/** Constant-time string comparison (prevents timing attacks on signature checks). */
export function safeEqual(a, b) {
  const A = Buffer.from(String(a)); const B = Buffer.from(String(b));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

/** Checkout signature = HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, KEY_SECRET) */
export function verifyPaymentSignature({ orderId, paymentId, signature }, secret = process.env.RAZORPAY_KEY_SECRET) {
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  return safeEqual(expected, signature);
}

/** Webhook signature = HMAC_SHA256(RAW request body, WEBHOOK_SECRET). Must use the raw bytes, not re-serialised JSON. */
export function verifyWebhookSignature(rawBody, signature, secret = process.env.RAZORPAY_WEBHOOK_SECRET) {
  if (!secret || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqual(expected, signature);
}

export async function createGatewayOrder(order) {
  return getClient().orders.create({
    amount: toPaise(order.totalAmount), currency: 'INR',
    receipt: String(order._id), notes: { orderId: String(order._id) },
  });
}
export const refundPayment = (paymentId, amountPaise, notes = {}) =>
  getClient().payments.refund(paymentId, { amount: amountPaise, speed: 'normal', notes });
export const fetchOrderPayments = (gatewayOrderId) => getClient().orders.fetchPayments(gatewayOrderId);
