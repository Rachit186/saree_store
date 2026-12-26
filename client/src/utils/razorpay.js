import http from '../api/http';
import { STORE } from '../config/store';

/** Load Razorpay's payment-window script only when someone actually pays (keeps the rest of the site light). */
export function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(window.Razorpay);
    s.onerror = () => reject(new Error('Could not load the payment window. Please check your internet connection and try again.'));
    document.body.appendChild(s);
  });
}

/**
 * Opens the Razorpay payment window for an order our server already created.
 *  payment = what the server returned (keyId, orderId, amount in paise...). The browser never decides the amount.
 *  onPaid()    : payment confirmed by our server (signature verified)
 *  onDismiss() : window closed without paying (the order stays unpaid and can be paid later)
 *  onFail(msg) : something went wrong; show msg
 */
export async function payWithRazorpay({ order, payment, onPaid, onDismiss, onFail }) {
  let Razorpay;
  try { Razorpay = await loadRazorpay(); } catch (e) { onFail?.(e.message); onDismiss?.(); return; }
  let finished = false;
  const rz = new Razorpay({
    key: payment.keyId, order_id: payment.orderId, amount: payment.amount, currency: payment.currency,
    name: STORE.name, description: `Order #${String(order._id).slice(-6).toUpperCase()}`,
    prefill: { name: payment.name, email: payment.email, contact: payment.contact },
    theme: { color: '#A81F3D' },
    // Called by Razorpay after a successful payment with { razorpay_order_id, razorpay_payment_id, razorpay_signature }.
    handler: async (resp) => {
      finished = true;
      try { await http.post('/payments/verify', { orderId: order._id, ...resp }); onPaid(); }
      catch (e) {
        // Money may have been taken. Our webhook will still mark the order paid, so send the customer to the order page.
        onFail?.(e.response?.data?.message || 'We could not confirm your payment yet. If money was deducted, your order will update shortly.');
        onDismiss?.();
      }
    },
    modal: { ondismiss: () => { if (!finished) onDismiss?.(); } },
  });
  rz.on('payment.failed', (r) => onFail?.(r?.error?.description || 'The payment failed. You can try again from your order page.'));
  rz.open();
}
