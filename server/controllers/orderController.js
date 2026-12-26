import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import { razorpayEnabled, createGatewayOrder } from '../services/razorpay.js';
import { cancelOrder, refundOrder, markPaid } from '../services/orders.js';
import { shippingFor, validateAddress } from '../services/orderRules.js';
import { sendOrderEmail } from '../services/mailer.js';

export const PAY_WINDOW_MIN = 30; // unpaid online orders hold stock for this long

/** Start (or resume) the Razorpay payment for an order. Returns what the browser needs to open the payment window. */
async function preparePayment(order, user) {
  let gatewayId = order.razorpay?.orderId;
  if (!gatewayId) {
    gatewayId = (await createGatewayOrder(order)).id;
    await Order.updateOne({ _id: order._id }, { $set: { 'razorpay.orderId': gatewayId } });
  }
  return {
    keyId: process.env.RAZORPAY_KEY_ID, // the KEY ID is public by design; the secret never leaves the server
    orderId: gatewayId, amount: Math.round(order.totalAmount * 100), currency: 'INR',
    name: user.name, email: user.email, contact: order.shippingAddress?.phone,
  };
}

/**
 * POST /api/orders   body: { items:[{productId,quantity,color}], shippingAddress, paymentMethod:'online'|'cod' }
 * 1. Validate everything. 2. Reserve stock ATOMICALLY per item. 3. Price comes from the DATABASE, never the browser.
 * 4. Online: create the Razorpay order and return payment details; COD: confirm straight away.
 */
export async function createOrder(req, res) {
  const reserved = []; // what we decremented, so we can undo if something fails before the order exists
  try {
    const { items, shippingAddress } = req.body;
    const method = req.body.paymentMethod === 'cod' ? 'cod' : 'online';
    if (!Array.isArray(items) || items.length === 0 || items.length > 20) return res.status(400).json({ message: 'Your cart is empty.' });
    const addr = validateAddress(shippingAddress);
    if (!addr.ok) return res.status(400).json({ message: addr.errors[0], errors: addr.errors });
    if (method === 'online' && !razorpayEnabled()) return res.status(400).json({ message: 'Online payment is not available right now. Please choose cash on delivery.' });
    if (method === 'cod' && process.env.COD_ENABLED === 'false') return res.status(400).json({ message: 'Cash on delivery is not available. Please pay online.' });

    // Stop someone hoarding stock with many unpaid orders
    const pending = await Order.countDocuments({ user: req.user._id, paymentMethod: 'online', paymentStatus: 'pending', status: 'placed' });
    if (pending >= 3) return res.status(429).json({ message: 'You have unpaid orders waiting. Please complete or cancel them first.' });

    const lines = [];
    for (const it of items) {
      const qty = Math.min(Math.max(parseInt(it.quantity, 10) || 1, 1), 10);
      if (!mongoose.isValidObjectId(it.productId)) throw new Error('One of the items is no longer available.');
      // The check (stock >= qty) and the subtract happen as ONE atomic step: no overselling even if two people buy the last piece.
      const p = await Product.findOneAndUpdate({ _id: it.productId, stock: { $gte: qty } }, { $inc: { stock: -qty, soldCount: qty } }, { new: true });
      if (!p) throw new Error('An item just sold out. Please review your cart.');
      reserved.push({ id: p._id, qty });
      lines.push({ product: p._id, name: p.name, unitPrice: p.price, quantity: qty, color: String(it.color || '').slice(0, 40) || undefined });
    }

    const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
    const shippingFee = shippingFor(subtotal);
    const order = await Order.create({
      user: req.user._id, items: lines, subtotal, shippingFee, totalAmount: subtotal + shippingFee,
      shippingAddress: addr.value, paymentMethod: method, paymentStatus: 'pending',
      expiresAt: method === 'online' ? new Date(Date.now() + PAY_WINDOW_MIN * 60000) : undefined,
      statusHistory: [{ status: 'placed', note: method === 'cod' ? 'Cash on delivery' : 'Awaiting payment' }],
    });

    let payment = null;
    if (method === 'online') {
      try { payment = await preparePayment(order, req.user); }
      catch (e) {
        console.error('Razorpay order creation failed:', e.error?.description || e.message);
        await cancelOrder(order, { by: 'system', reason: 'Could not start payment' }); // releases the stock
        return res.status(502).json({ message: 'Could not start the payment. Please try again.' });
      }
    }
    await User.updateOne({ _id: req.user._id }, { $set: { cart: [] } });
    if (method === 'cod') sendOrderEmail(req.user, order, 'placed');
    res.status(201).json({ order, payment });
  } catch (err) {
    // Compensating action: give back anything we already reserved.
    await Promise.all(reserved.map((r) => Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty, soldCount: -r.qty } })));
    res.status(409).json({ message: err.message });
  }
}

const findMine = (req) => (mongoose.isValidObjectId(req.params.id) ? Order.findOne({ _id: req.params.id, user: req.user._id }) : null);

export const myOrders = async (req, res) =>
  res.json(await Order.find({ user: req.user._id, channel: 'online' }).sort({ createdAt: -1 }).limit(100));

export async function getMyOrder(req, res) {
  const order = await findMine(req);
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  res.json(order);
}

// POST /api/orders/:id/pay : resume payment for an unpaid online order that has not expired
export async function payOrder(req, res) {
  const order = await findMine(req);
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.paymentMethod !== 'online') return res.status(400).json({ message: 'This order is not an online-payment order.' });
  if (order.status === 'cancelled') return res.status(409).json({ message: 'This order was cancelled. Please place a new order.' });
  if (order.paymentStatus === 'paid') return res.status(409).json({ message: 'This order is already paid.' });
  if (order.expiresAt && order.expiresAt < new Date()) return res.status(409).json({ message: 'This order has expired. Please place a new order.' });
  try { res.json({ order, payment: await preparePayment(order, req.user) }); }
  catch (e) { console.error('Razorpay error:', e.error?.description || e.message); res.status(502).json({ message: 'Could not start the payment. Please try again.' }); }
}

// POST /api/orders/:id/cancel : customers may cancel until the shop starts packing
export async function cancelMyOrder(req, res) {
  const order = await findMine(req);
  if (!order) return res.status(404).json({ message: 'Order not found.' });
  if (order.status !== 'placed') return res.status(409).json({ message: 'This order can no longer be cancelled online. Please contact the shop.' });
  res.json(await cancelOrder(order, { by: 'customer', reason: String(req.body.reason || 'Cancelled by customer').slice(0, 200) }));
}

// ---- Admin ----
export const listOrders = async (req, res) =>
  res.json(await Order.find(req.query.status ? { status: req.query.status } : {}).sort({ createdAt: -1 }).populate('user', 'name email').limit(100));

const SHIPPING_STAGES = ['packed', 'shipped', 'out_for_delivery', 'delivered'];

// PATCH /api/admin/orders/:id  body: { status, courier, trackingNumber, note }
export async function updateOrderStatus(req, res) {
  const { status, courier, trackingNumber, note } = req.body;
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.status === 'cancelled') return res.status(409).json({ message: 'Cancelled orders cannot be changed.' });

  if (status === 'cancelled') {
    // Restores stock and refunds automatically if it was paid online.
    return res.json(await cancelOrder(order, { by: 'admin', reason: note || 'Cancelled by the shop' }));
  }
  if (status) {
    // Never ship an online order that has not been paid.
    if (order.paymentMethod === 'online' && order.paymentStatus !== 'paid' && SHIPPING_STAGES.includes(status))
      return res.status(409).json({ message: 'Payment has not been received for this order yet.' });
    order.status = status;
    order.statusHistory.push({ status, note });
    // Cash on delivery is collected when the parcel is delivered.
    if (status === 'delivered' && order.paymentMethod === 'cod' && order.paymentStatus === 'pending') { order.paymentStatus = 'paid'; order.paidAt = new Date(); }
  }
  if (courier || trackingNumber) order.tracking = { courier, trackingNumber };
  await order.save();
  if (status === 'shipped' && order.user?.email) sendOrderEmail(order.user, order, 'shipped');
  res.json(order);
}

// POST /api/admin/orders/:id/refund : manual refund (for example a returned parcel)
export async function refundOrderAdmin(req, res) {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  try { res.json(await refundOrder(order, String(req.body.note || 'Refund issued by the shop').slice(0, 200))); }
  catch (e) { res.status(409).json({ message: e.error?.description || e.message }); }
}

export { markPaid };
