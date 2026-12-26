// Usage:  npm run seed          (adds demo data, wipes ONLY the demo collections first)
//         npm run seed -- --keep-users   (keep real users/admins; recommended once you have real accounts)
// SAFETY: refuses to run when NODE_ENV=production unless you pass --force.
import 'dotenv/config';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Supplier from '../models/Supplier.js';
import Order from '../models/Order.js';
import User from '../models/User.js';

if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to seed in production. Pass --force if you really mean it.'); process.exit(1);
}
await mongoose.connect(process.env.MONGO_URI);

// 1) Wipe demo collections (users only if not --keep-users) and rebuild indexes.
await Promise.all([Product.deleteMany({}), Supplier.deleteMany({}), Order.deleteMany({})]);
if (!process.argv.includes('--keep-users')) await User.deleteMany({ email: 'demo@customer.com' });
await Promise.all([Product.syncIndexes(), Order.syncIndexes(), User.syncIndexes()]);

// 2) Suppliers
const [kanchi, surat] = await Supplier.insertMany([
  { name: 'Sri Murugan Weavers', contactPerson: 'R. Murugan', phone: '+91 98940 11122', address: 'Kanchipuram, Tamil Nadu', gstin: '33ABCDE1234F1Z5' },
  { name: 'Surat Textile Hub', contactPerson: 'M. Patel', phone: '+91 97120 33445', address: 'Surat, Gujarat', gstin: '24PQRSX6789L1Z2' },
]);

// 3) Products. imageUrl points to the demo PNGs served by Express at /assets/seed/*
const C = (name, hex) => ({ name, hex });
const soon = new Date(Date.now() + 3 * 864e5);
const P = (n, name, material, occasion, price, stock, sold, imgNo, colors, extra = {}) => ({
  name, material, occasion, price, stock, soldCount: sold, imageUrl: `/assets/seed/saree${imgNo}.png`,
  barcode: `89012345${String(n).padStart(5, '0')}`, colors, supplier: material === 'Cotton' ? surat._id : kanchi._id,
  description: `A ${material.toLowerCase()} saree with a rich woven border and pallu, made for ${occasion.toLowerCase()} wear.`, ...extra,
});
const products = await Product.insertMany([
  P(1, 'Maroon Zari Kanjivaram', 'Silk', 'Wedding', 14500, 6, 42, 1, [C('Maroon', '#961C30'), C('Green', '#186E52'), C('Indigo', '#263A78'), C('Gold', '#C88C1E')], { saleEndsAt: soon }),
  P(2, 'Emerald Temple Border Silk', 'Silk', 'Wedding', 9800, 4, 35, 2, [C('Green', '#186E52'), C('Red', '#C0172F'), C('Teal', '#147880')]),
  P(3, 'Indigo Soft Silk', 'Silk', 'Festive', 4800, 12, 28, 3, [C('Indigo', '#263A78'), C('Red', '#C0172F'), C('Pink', '#C45A78')]),
  P(4, 'Mustard Banarasi Brocade', 'Banarasi', 'Wedding', 17900, 3, 15, 4, [C('Mustard', '#C88C1E'), C('Maroon', '#961C30')]),
  P(5, 'Rose Georgette Party Wear', 'Georgette', 'Party', 3200, 18, 22, 5, [C('Pink', '#C45A78'), C('Teal', '#147880'), C('Red', '#C0172F')]),
  P(6, 'Teal Chiffon Evening Saree', 'Chiffon', 'Party', 2600, 25, 19, 6, [C('Teal', '#147880'), C('Indigo', '#263A78'), C('Pink', '#C45A78')]),
  P(7, 'Everyday Cotton, Indigo', 'Cotton', 'Casual', 1250, 40, 61, 3, [C('Indigo', '#263A78'), C('Green', '#186E52'), C('Mustard', '#C88C1E')]),
  P(8, 'Handloom Cotton, Mustard', 'Cotton', 'Casual', 1650, 30, 48, 4, [C('Mustard', '#C88C1E'), C('Red', '#C0172F')]),
  P(9, 'Office Linen, Teal', 'Linen', 'Casual', 2200, 14, 12, 6, [C('Teal', '#147880'), C('Pink', '#C45A78')]),
  P(10, 'Festive Silk Red', 'Silk', 'Festive', 6200, 2, 31, 1, [C('Red', '#C0172F'), C('Maroon', '#961C30')], { saleEndsAt: soon }),
  P(11, 'Rose Cotton Silk Blend', 'Cotton', 'Festive', 2900, 0, 24, 5, [C('Pink', '#C45A78'), C('Green', '#186E52')]), // sold out on purpose
  P(12, 'Green Georgette Daily', 'Georgette', 'Casual', 1900, 22, 17, 2, [C('Green', '#186E52'), C('Indigo', '#263A78')]),
]);

// 4) Demo customers + ~30 days of random online orders so the dashboard charts have data.
const pepper = (pw) => crypto.createHmac('sha256', process.env.PEPPER).update(pw).digest('hex');
const hash = await bcrypt.hash(pepper('Demo@12345'), 10);
const customers = [];
for (const [name, email] of [['Demo Customer', 'demo@customer.com'], ['Priya S', 'priya@example.com'], ['Lakshmi R', 'lakshmi@example.com'], ['Anita K', 'anita@example.com']]) {
  await User.updateOne({ email }, { $set: { name, email, passwordHash: hash } }, { upsert: true });
  customers.push(await User.findOne({ email }));
}
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const stages = ['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'delivered', 'delivered'];
const orders = [];
for (let day = 29; day >= 0; day--) {
  for (let k = 0; k < 1 + Math.floor(Math.random() * 3); k++) {
    const prod = pick(products), qty = 1 + Math.floor(Math.random() * 2);
    const at = new Date(Date.now() - day * 864e5 - Math.random() * 6e7);
    const channel = Math.random() < 0.3 ? 'offline' : 'online';
    const user = channel === 'offline' ? customers[0] : pick(customers);
    orders.push({
      user: user._id, channel, createdAt: at, updatedAt: at,
      status: channel === 'offline' ? 'delivered' : (day > 5 ? 'delivered' : pick(stages)),
      paymentMethod: channel === 'offline' ? 'offline' : 'online', paymentStatus: 'paid', subtotal: prod.price * qty, totalAmount: prod.price * qty,
      items: [{ product: prod._id, name: prod.name, unitPrice: prod.price, quantity: qty }],
      shippingAddress: { line1: '12 Gandhi Road', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641002', phone: '9876543210' },
      statusHistory: [{ status: 'placed', at }],
    });
  }
}
await Order.insertMany(orders, { timestamps: false });

console.log(`Seeded ${products.length} products, 2 suppliers, ${customers.length} customers, ${orders.length} orders.`);
console.log('Demo login: demo@customer.com / Demo@12345  (create your admin with: npm run seed:admin)');
await mongoose.disconnect();
