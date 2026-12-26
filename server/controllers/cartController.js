import User from '../models/User.js';
import Product from '../models/Product.js';

/**
 * Cart + wishlist ("My Wardrobe") live INSIDE the User document (embedded arrays).
 * Why embedded? They are always read together with the user and never queried alone,
 * so one read fetches everything (no joins). `protect` strips the cart for speed,
 * so these handlers re-load the full user.
 */
const load = (id) => User.findById(id);

// GET /api/cart -> items with live product data (price/stock are never trusted from the cart itself)
export async function getCart(req, res) {
  const user = await load(req.user._id).populate('cart.product', 'name price imageUrl stock colors material');
  // Drop lines whose product was deleted.
  res.json(user.cart.filter((l) => l.product));
}

// POST /api/cart  body: { productId, color, quantity? }  -> adds, or increases quantity if the same product+colour exists
export async function addToCart(req, res) {
  const { productId, color } = req.body;
  const qty = Math.max(1, parseInt(req.body.quantity, 10) || 1);
  const product = await Product.findById(productId);
  if (!product) return res.status(404).json({ message: 'Saree not found.' });

  const user = await load(req.user._id);
  const line = user.cart.find((l) => String(l.product) === productId && l.color === color);
  const newQty = (line?.quantity || 0) + qty;
  if (newQty > product.stock) return res.status(409).json({ message: `Only ${product.stock} in stock.` });

  if (line) line.quantity = newQty;
  else user.cart.push({ product: productId, color, quantity: qty });

  user.cartUpdatedAt = new Date();       // restarts the abandoned-cart clock
  user.abandonedEmailSentAt = undefined; // allow a fresh reminder later
  await user.save();
  res.json({ count: user.cart.reduce((n, l) => n + l.quantity, 0) });
}

// PUT /api/cart  body: { productId, color, quantity }  -> sets quantity; 0 removes the line
export async function setCartQuantity(req, res) {
  const { productId, color } = req.body;
  const qty = parseInt(req.body.quantity, 10) || 0;
  const user = await load(req.user._id);
  const i = user.cart.findIndex((l) => String(l.product) === productId && l.color === color);
  if (i === -1) return res.status(404).json({ message: 'Not in cart.' });
  if (qty <= 0) user.cart.splice(i, 1);
  else {
    const product = await Product.findById(productId);
    if (qty > (product?.stock ?? 0)) return res.status(409).json({ message: `Only ${product?.stock ?? 0} in stock.` });
    user.cart[i].quantity = qty;
  }
  user.cartUpdatedAt = new Date();
  await user.save();
  res.json({ ok: true });
}

// GET /api/wishlist
export async function getWishlist(req, res) {
  const user = await load(req.user._id).populate('wishlist');
  res.json(user.wishlist);
}

// POST /api/wishlist/:productId -> toggle (add if missing, remove if present)
export async function toggleWishlist(req, res) {
  const user = await load(req.user._id);
  const id = req.params.productId;
  const exists = user.wishlist.some((p) => String(p) === id);
  if (exists) user.wishlist.pull(id); else user.wishlist.push(id);
  await user.save();
  res.json({ saved: !exists });
}
