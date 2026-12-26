import Product from '../models/Product.js';
import Order from '../models/Order.js';

/**
 * POST /api/admin/stock/barcode-sale   body: { barcode: "8901234567890", quantity: 1 }
 * Called when the scanner (or manual search) records an OFFLINE sale.
 *
 * WHY findOneAndUpdate with a condition?
 * Reading stock, subtracting in JS, then saving is a RACE CONDITION: two sales at the
 * same moment would both read "1" and both succeed => oversold. Mongo executes one
 * findOneAndUpdate atomically, so the check (`stock >= qty`) and the decrement
 * ($inc) happen as a single indivisible step. Online checkout uses the same pattern.
 */
export async function barcodeSale(req, res) {
  try {
    const barcode = String(req.body.barcode || '').trim();
    const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);
    if (!barcode) return res.status(400).json({ message: 'Barcode or product ID required.' });

    // Allow manual fallback: a 24-char Mongo ID instead of a barcode.
    const match = /^[a-f\d]{24}$/i.test(barcode) ? { _id: barcode } : { barcode };

    const product = await Product.findOneAndUpdate(
      { ...match, stock: { $gte: quantity } },
      { $inc: { stock: -quantity, soldCount: quantity } },
      { new: true } // return the document AFTER the update
    );

    if (!product) {
      // Either the barcode is unknown or stock is too low; tell the cashier which.
      const exists = await Product.findOne(match).select('name stock');
      return res.status(exists ? 409 : 404).json({
        message: exists ? `Only ${exists.stock} left of "${exists.name}".` : 'No product with that barcode.',
      });
    }

    // Record the sale so analytics (daily sales, best sellers) include offline revenue.
    await Order.create({
      user: req.user._id, channel: 'offline', paymentMethod: 'offline', status: 'delivered', paymentStatus: 'paid', stockRestored: false,
      items: [{ product: product._id, name: product.name, unitPrice: product.price, quantity }],
      subtotal: product.price * quantity, totalAmount: product.price * quantity,
    });

    res.json({ message: 'Stock updated.', product: { id: product._id, name: product.name, stock: product.stock } });
  } catch (err) {
    res.status(500).json({ message: 'Could not update stock.' });
  }
}
