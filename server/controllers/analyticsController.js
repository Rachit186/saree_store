import Order from '../models/Order.js';
import Product from '../models/Product.js';

// GET /api/admin/analytics  -> everything the dashboard needs in one round trip.
export async function dashboard(req, res) {
  const since = new Date(Date.now() - 30 * 864e5);
  // Count an order only if it is paid, or cash-on-delivery (collected at the door). Unpaid online and refunded orders are excluded.
  const valid = { createdAt: { $gte: since }, status: { $ne: 'cancelled' }, $or: [{ paymentStatus: 'paid' }, { paymentMethod: 'cod' }] };

  const [daily, bestSellers, topCustomers, lowStock] = await Promise.all([
    // Aggregation pipeline = stages that transform data, like an assembly line.
    Order.aggregate([
      { $match: valid },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Kolkata' } },
                  revenue: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: valid }, { $unwind: '$items' },
      { $group: { _id: '$items.product', name: { $first: '$items.name' },
                  units: { $sum: '$items.quantity' }, revenue: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } } } },
      { $sort: { units: -1 } }, { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: { ...valid, channel: 'online' } },
      { $group: { _id: '$user', spent: { $sum: '$totalAmount' }, orders: { $sum: 1 } } },
      { $sort: { spent: -1 } }, { $limit: 5 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } },
      { $project: { spent: 1, orders: 1, name: { $arrayElemAt: ['$u.name', 0] }, email: { $arrayElemAt: ['$u.email', 0] } } },
    ]),
    Product.find({ stock: { $lte: 5 } }).sort({ stock: 1 }).select('name stock barcode').limit(20),
  ]);

  res.json({ daily, bestSellers, topCustomers, lowStock });
}
