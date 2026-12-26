import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: String,        // SNAPSHOT: later price/name edits must not rewrite history
  unitPrice: Number,   // snapshot
  quantity: { type: Number, required: true, min: 1 },
  color: String,
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [orderItemSchema],
  subtotal: Number,                       // sum of item prices (before shipping)
  shippingFee: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true }, // what the customer pays = subtotal + shippingFee
  shippingAddress: { line1: String, city: String, state: String, pincode: String, phone: String },
  // online = Razorpay (UPI/cards/netbanking), cod = cash on delivery, offline = sold in the physical store
  paymentMethod: { type: String, enum: ['online', 'cod', 'offline'], default: 'online' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
  razorpay: { orderId: String, paymentId: String, refundId: String },
  paidAt: Date,
  // Unpaid ONLINE orders hold stock only until this time; the expiry job then cancels them and releases the stock.
  expiresAt: Date,
  stockRestored: { type: Boolean, default: false }, // makes "give the stock back" safe to attempt twice
  needsAttention: { type: Boolean, default: false }, // shown in admin: e.g. a refund failed and needs a manual look
  cancelReason: String,
  cancelledBy: { type: String, enum: ['customer', 'admin', 'system'] },
  // Fulfilment pipeline shown on the admin "Order Fulfilment" screen.
  status: { type: String, enum: ['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'],
            default: 'placed', index: true },
  tracking: { courier: String, trackingNumber: String },
  statusHistory: [{ status: String, note: String, at: { type: Date, default: Date.now } }],
  channel: { type: String, enum: ['online', 'offline'], default: 'online' },
}, { timestamps: true });

orderSchema.index({ paymentMethod: 1, paymentStatus: 1, status: 1, expiresAt: 1 }); // used by the expiry job
orderSchema.index({ 'razorpay.orderId': 1 }, { sparse: true });                      // webhook lookups

export default mongoose.model('Order', orderSchema);
