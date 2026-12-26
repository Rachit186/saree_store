import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { razorpayEnabled, refundPayment, toPaise } from './razorpay.js';

/**
 * Order lifecycle helpers. Every important state change is ONE atomic database update with a condition
 * (e.g. "only if still pending"), so two things happening at the same moment (customer closes the tab while the
 * webhook arrives while the expiry job runs) can never double-pay, double-refund or double-restore stock.
 */

/** Put the reserved stock back, exactly once (the stockRestored flag is claimed atomically). */
export async function restoreStock(orderId) {
  const claimed = await Order.findOneAndUpdate({ _id: orderId, stockRestored: false }, { $set: { stockRestored: true } }, { new: true });
  if (!claimed) return false;
  await Promise.all(claimed.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, soldCount: -i.quantity } })));
  return true;
}

/** Refund a paid online order in full. Claims the refund first so it can never run twice. */
export async function refundOrder(order, note = 'Refund initiated') {
  if (!razorpayEnabled()) throw new Error('Razorpay is not configured on the server.');
  const claimed = await Order.findOneAndUpdate({ _id: order._id, paymentMethod: 'online', paymentStatus: 'paid', 'razorpay.paymentId': { $exists: true } }, { $set: { paymentStatus: 'refunded' } }, { new: true });
  if (!claimed) throw new Error('This order has no online payment that can be refunded.');
  try {
    const refund = await refundPayment(claimed.razorpay.paymentId, toPaise(claimed.totalAmount), { orderId: String(claimed._id) });
    return await Order.findByIdAndUpdate(claimed._id, { $set: { 'razorpay.refundId': refund.id }, $push: { statusHistory: { status: claimed.status, note } } }, { new: true });
  } catch (e) {
    // Razorpay refused: undo our claim and flag the order so the owner sees it in the admin panel.
    await Order.updateOne({ _id: claimed._id }, { $set: { paymentStatus: 'paid', needsAttention: true }, $push: { statusHistory: { status: claimed.status, note: `Refund FAILED: ${String(e.error?.description || e.message).slice(0, 150)}` } } });
    throw e;
  }
}

/** Mark an order paid (idempotent). A payment that arrives AFTER the order was cancelled is refunded automatically. */
export async function markPaid(order, paymentId) {
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, paymentStatus: { $in: ['pending', 'failed'] } },
    { $set: { paymentStatus: 'paid', paidAt: new Date(), 'razorpay.paymentId': paymentId }, $push: { statusHistory: { status: order.status, note: 'Payment received' } } },
    { new: true },
  );
  if (!updated) return { order: await Order.findById(order._id), changed: false };
  if (updated.status === 'cancelled') {
    try { return { order: await refundOrder(updated, 'Paid after the order was cancelled: refunded automatically'), changed: false }; }
    catch { return { order: await Order.findById(order._id), changed: false }; } // refundOrder already flagged needsAttention
  }
  return { order: updated, changed: true };
}

/**
 * Cancel an order: set status, give stock back, and refund if it was already paid online.
 * Safe to call twice (second call does nothing).
 */
export async function cancelOrder(order, { by, reason }) {
  const cancelled = await Order.findOneAndUpdate(
    { _id: order._id, status: { $ne: 'cancelled' } },
    { $set: { status: 'cancelled', cancelledBy: by, cancelReason: reason }, $push: { statusHistory: { status: 'cancelled', note: reason } } },
    { new: true },
  );
  if (!cancelled) return Order.findById(order._id); // already cancelled
  await restoreStock(cancelled._id);

  // Unpaid -> failed (conditional: if a payment landed in the meantime this matches nothing and we refund below)
  const failed = await Order.findOneAndUpdate({ _id: cancelled._id, paymentStatus: 'pending' }, { $set: { paymentStatus: 'failed' } }, { new: true });
  if (!failed) {
    const fresh = await Order.findById(cancelled._id);
    if (fresh.paymentMethod === 'online' && fresh.paymentStatus === 'paid') {
      try { await refundOrder(fresh, 'Order cancelled: refund initiated'); } catch { /* flagged needsAttention by refundOrder */ }
    }
  }
  return Order.findById(cancelled._id);
}
