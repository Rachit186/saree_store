import mongoose from 'mongoose';

const cartItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  quantity: { type: Number, default: 1, min: 1 },
  color: String, // the swatch the customer picked
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  // Stores the bcrypt hash ONLY. `select:false` hides it from queries by default,
  // so a stray `res.json(user)` can never leak it. Login opts in with .select('+passwordHash').
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }], // "My Wardrobe"
  cart: [cartItemSchema],
  // Bumped whenever the cart changes; the abandoned-cart job compares it to "now".
  cartUpdatedAt: Date,
  abandonedEmailSentAt: Date,
  // Password reset: we store only a HASH of the emailed token, and it expires after 1 hour.
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false },
}, { timestamps: true });

export default mongoose.model('User', userSchema);
