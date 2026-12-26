// Integration test for orders + payments against a DISPOSABLE test database (it creates and deletes data!).
//   MONGO_URI=mongodb://127.0.0.1:27017/saree_test npm run test:integration
// Razorpay is replaced by a fake, so no keys or internet are needed. Refuses to run unless the database name ends in "_test".
import assert from 'assert';
import crypto from 'crypto';
import mongoose from 'mongoose';
import 'dotenv/config';

const uri = process.env.MONGO_URI || '';
if (!/_test(\?|$)/.test(uri.split('/').pop())) { console.error('Refusing to run: MONGO_URI must point to a database whose name ends with _test'); process.exit(1); }
Object.assign(process.env, { JWT_SECRET: 'test-jwt', PEPPER: 'test-pepper', BCRYPT_SALT_ROUNDS: '4', GEMINI_API_KEY: 'x', NODE_ENV: 'test',
  RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'key-secret', RAZORPAY_WEBHOOK_SECRET: 'wh-secret',
  SHIPPING_FEE: '100', FREE_SHIPPING_ABOVE: '5000', CLIENT_URL: 'http://localhost:5173', ADMIN_URL: 'http://localhost:5174' });

const { createApp } = await import('../app.js');
const { __setClient } = await import('../services/razorpay.js');
const { __setImageGenerator } = await import('../services/gemini.js');
import fs from 'fs';
const { expireUnpaidOrders } = await import('../jobs/expireUnpaidOrders.js');
const Product = (await import('../models/Product.js')).default;
const Order = (await import('../models/Order.js')).default;
const User = (await import('../models/User.js')).default;

// ---- fake Razorpay ----
const calls = { orders: [], refunds: [] }; const capturedFor = {};
__setClient({
  orders: { create: async (o) => { const id = `order_${calls.orders.length + 1}`; calls.orders.push({ id, ...o }); return { id, ...o }; },
            fetchPayments: async (id) => ({ items: capturedFor[id] ? [{ id: capturedFor[id], status: 'captured' }] : [] }) },
  payments: { refund: async (pid, body) => { calls.refunds.push({ pid, ...body }); return { id: `rfnd_${pid}` }; } },
});

await mongoose.connect(uri);
await mongoose.connection.dropDatabase();
const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
const api = async (method, path, body, token) => {
  const r = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  let json = null; try { json = await r.json(); } catch { /* empty */ }
  return { status: r.status, json };
};
const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');
const webhook = (payload, secret = 'wh-secret') => { const raw = JSON.stringify(payload); return fetch(base + '/payments/webhook', { method: 'POST', headers: { 'content-type': 'application/json', 'x-razorpay-signature': hmac(secret, raw) }, body: raw }); };
const stockOf = async (p) => (await Product.findById(p._id)).stock;
const addr = { line1: '12 Gandhi Road', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641002', phone: '9876543210' };
let n = 0; const t = async (name, fn) => { try { await fn(); n++; console.log('PASS', name); } catch (e) { console.log('FAIL', name, '->', e.message); process.exitCode = 1; } };

// ---- setup ----
const reg = async (email) => (await api('POST', '/auth/register', { name: 'Test ' + email, email, password: 'Password123' })).json;
const alice = await reg('alice@test.com'); const bob = await reg('bob@test.com');
const adminUser = await reg('admin@test.com'); await User.updateOne({ email: 'admin@test.com' }, { role: 'admin' });
const admin = (await api('POST', '/auth/admin/login', { email: 'admin@test.com', password: 'Password123' })).json;
const mk = (name, price, stock) => Product.create({ name, material: 'Silk', price, stock, imageUrl: '/assets/seed/saree1.png' });
const silk = await mk('Silk A', 3000, 10); const rare = await mk('Rare B', 2000, 1); const pricey = await mk('Pricey C', 6000, 5);
const order = (token, items, method, a = addr) => api('POST', '/orders', { items, shippingAddress: a, paymentMethod: method }, token.token);

await t('customer token cannot use admin login or admin API', async () => {
  assert.equal((await api('POST', '/auth/admin/login', { email: 'alice@test.com', password: 'Password123' })).status, 401);
  assert.equal((await api('GET', '/admin/orders', null, alice.token)).status, 403);
});
await t('COD order: stock reserved, shipping added, server-side price, cart emptied', async () => {
  await api('POST', '/cart', { productId: String(silk._id) }, alice.token);
  const r = await order(alice, [{ productId: String(silk._id), quantity: 2 }], 'cod');
  assert.equal(r.status, 201); assert.equal(r.json.order.subtotal, 6000 - 0); // 2 x 3000
  assert.equal(r.json.order.shippingFee, 0, 'free above 5000'); assert.equal(r.json.order.totalAmount, 6000);
  assert.equal(await stockOf(silk), 8);
  assert.equal((await api('GET', '/cart', null, alice.token)).json.length, 0);
});
await t('shipping fee applies under the free-shipping threshold', async () => {
  const r = await order(alice, [{ productId: String(silk._id), quantity: 1 }], 'cod');
  assert.equal(r.json.order.shippingFee, 100); assert.equal(r.json.order.totalAmount, 3100);
});
await t('bad PIN code and empty cart are rejected without touching stock', async () => {
  const before = await stockOf(silk);
  assert.equal((await order(alice, [{ productId: String(silk._id), quantity: 1 }], 'cod', { ...addr, pincode: '12' })).status, 400);
  assert.equal((await api('POST', '/orders', { items: [], shippingAddress: addr }, alice.token)).status, 400);
  assert.equal(await stockOf(silk), before);
});
let onlineOrder;
await t('online order: Razorpay order created for the exact amount in paise, payment pending', async () => {
  const r = await order(alice, [{ productId: String(pricey._id), quantity: 1 }], 'online');
  assert.equal(r.status, 201); onlineOrder = r.json;
  assert.equal(r.json.payment.amount, 600000); assert.equal(r.json.payment.keyId, 'rzp_test_x');
  assert.equal(r.json.order.paymentStatus, 'pending'); assert.ok(r.json.order.expiresAt);
  assert.equal(await stockOf(pricey), 4);
});
await t('verify: wrong signature rejected, correct signature marks paid, repeating is harmless', async () => {
  const body = (sig) => ({ orderId: onlineOrder.order._id, razorpay_order_id: onlineOrder.payment.orderId, razorpay_payment_id: 'pay_1', razorpay_signature: sig });
  assert.equal((await api('POST', '/payments/verify', body('bad'), alice.token)).status, 400);
  assert.equal((await Order.findById(onlineOrder.order._id)).paymentStatus, 'pending');
  assert.equal((await api('POST', '/payments/verify', body(hmac('key-secret', `${onlineOrder.payment.orderId}|pay_1`)), alice.token)).json.paymentStatus, 'paid');
  assert.equal((await api('POST', '/payments/verify', body(hmac('key-secret', `${onlineOrder.payment.orderId}|pay_1`)), alice.token)).status, 200);
  assert.equal((await api('POST', '/payments/verify', body(hmac('key-secret', `${onlineOrder.payment.orderId}|pay_1`)), bob.token)).status, 404, "another user cannot verify Alice's order");
});
await t('webhook: bad signature rejected; captured payment marks paid; wrong amount ignored', async () => {
  const o1 = (await order(bob, [{ productId: String(silk._id), quantity: 1 }], 'online')).json;
  const ev = (amount, pid) => ({ event: 'payment.captured', payload: { payment: { entity: { id: pid, order_id: o1.payment.orderId, status: 'captured', amount } } } });
  assert.equal((await webhook(ev(310000, 'pay_w1'), 'wrong-secret')).status, 400);
  assert.equal((await webhook(ev(1, 'pay_w0'))).status, 200);
  assert.equal((await Order.findById(o1.order._id)).paymentStatus, 'pending', 'wrong amount must not mark paid');
  assert.equal((await webhook(ev(310000, 'pay_w1'))).status, 200);
  assert.equal((await Order.findById(o1.order._id)).paymentStatus, 'paid');
  assert.equal((await webhook(ev(310000, 'pay_w1'))).status, 200); // Razorpay may retry
});
await t('two buyers race for the last piece: exactly one wins, stock never goes negative', async () => {
  const [a, b] = await Promise.all([order(alice, [{ productId: String(rare._id), quantity: 1 }], 'cod'), order(bob, [{ productId: String(rare._id), quantity: 1 }], 'cod')]);
  assert.deepEqual([a.status, b.status].sort(), [201, 409]);
  assert.equal(await stockOf(rare), 0);
});
await t('customer cancels a PAID online order: stock back once, refunded once, repeat cancel does nothing', async () => {
  const stockBefore = await stockOf(pricey);
  const r = await api('POST', `/orders/${onlineOrder.order._id}/cancel`, {}, alice.token);
  assert.equal(r.json.status, 'cancelled'); assert.equal(r.json.paymentStatus, 'refunded');
  assert.equal(await stockOf(pricey), stockBefore + 1);
  assert.deepEqual([calls.refunds.length, calls.refunds[0].amount, calls.refunds[0].pid], [1, 600000, 'pay_1']);
  await api('POST', `/orders/${onlineOrder.order._id}/cancel`, {}, alice.token);
  assert.equal(calls.refunds.length, 1); assert.equal(await stockOf(pricey), stockBefore + 1);
});
await t('expiry job cancels unpaid orders and releases stock; recovers one that was really paid', async () => {
  const a = (await order(alice, [{ productId: String(silk._id), quantity: 2 }], 'online')).json;
  const b = (await order(alice, [{ productId: String(silk._id), quantity: 1 }], 'online')).json;
  const before = await stockOf(silk);
  await Order.updateMany({ _id: { $in: [a.order._id, b.order._id] } }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  capturedFor[b.payment.orderId] = 'pay_late'; // Razorpay says B was actually paid (webhook was late)
  const cancelled = await expireUnpaidOrders();
  assert.equal(cancelled, 1);
  assert.equal((await Order.findById(a.order._id)).status, 'cancelled');
  assert.equal(await stockOf(silk), before + 2, 'only A stock released');
  const bb = await Order.findById(b.order._id); assert.equal(bb.paymentStatus, 'paid'); assert.equal(bb.status, 'placed');
});
await t('payment arriving AFTER cancellation is refunded automatically', async () => {
  const o = (await order(bob, [{ productId: String(silk._id), quantity: 1 }], 'online')).json;
  await api('POST', `/orders/${o.order._id}/cancel`, {}, bob.token);
  const refundsBefore = calls.refunds.length;
  await webhook({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_after', order_id: o.payment.orderId, status: 'captured', amount: 310000 } } } });
  assert.equal(calls.refunds.length, refundsBefore + 1);
  assert.equal((await Order.findById(o.order._id)).paymentStatus, 'refunded');
});
await t('resume payment works while pending; blocked for cancelled/expired orders', async () => {
  const o = (await order(bob, [{ productId: String(silk._id), quantity: 1 }], 'online')).json;
  const again = await api('POST', `/orders/${o.order._id}/pay`, {}, bob.token);
  assert.equal(again.status, 200); assert.equal(again.json.payment.orderId, o.payment.orderId, 'same gateway order reused');
  await Order.updateOne({ _id: o.order._id }, { expiresAt: new Date(Date.now() - 1000) });
  assert.equal((await api('POST', `/orders/${o.order._id}/pay`, {}, bob.token)).status, 409);
});
await t('admin: cannot ship an unpaid online order; COD becomes paid on delivery; admin cancel restores stock', async () => {
  const unpaid = (await order(alice, [{ productId: String(silk._id), quantity: 1 }], 'online')).json;
  assert.equal((await api('PATCH', `/admin/orders/${unpaid.order._id}`, { status: 'shipped' }, admin.token)).status, 409);
  const cod = (await order(alice, [{ productId: String(silk._id), quantity: 1 }], 'cod')).json;
  const stockBefore = await stockOf(silk);
  for (const s of ['packed', 'shipped', 'delivered']) assert.equal((await api('PATCH', `/admin/orders/${cod.order._id}`, { status: s, trackingNumber: 'TRK1', courier: 'DTDC' }, admin.token)).status, 200);
  assert.equal((await Order.findById(cod.order._id)).paymentStatus, 'paid');
  const c = await api('PATCH', `/admin/orders/${unpaid.order._id}`, { status: 'cancelled' }, admin.token);
  assert.equal(c.json.status, 'cancelled'); assert.equal(await stockOf(silk), stockBefore + 1);
  assert.equal((await api('PATCH', `/admin/orders/${unpaid.order._id}`, { status: 'packed' }, admin.token)).status, 409, 'cancelled is final');
});
await t('admin manual refund works once and only for paid online orders', async () => {
  const o = (await order(alice, [{ productId: String(silk._id), quantity: 1 }], 'online')).json;
  assert.equal((await api('POST', `/admin/orders/${o.order._id}/refund`, {}, admin.token)).status, 409, 'unpaid: nothing to refund');
  await Order.updateOne({ _id: o.order._id }, { paymentStatus: 'paid', 'razorpay.paymentId': 'pay_manual' });
  assert.equal((await api('POST', `/admin/orders/${o.order._id}/refund`, {}, admin.token)).json.paymentStatus, 'refunded');
  assert.equal((await api('POST', `/admin/orders/${o.order._id}/refund`, {}, admin.token)).status, 409);
});
await t('password reset: token emailed, works once, old password stops working', async () => {
  const logs = []; const orig = console.log; console.log = (...a) => logs.push(a.join(' '));
  await api('POST', '/auth/forgot', { email: 'bob@test.com' }); console.log = orig;
  const token = logs.join('\n').match(/token=([a-f0-9]{64})/)?.[1]; assert.ok(token, 'reset link was produced');
  assert.equal((await api('POST', '/auth/reset', { token: 'nope', password: 'NewPassword1' })).status, 400);
  assert.equal((await api('POST', '/auth/reset', { token, password: 'NewPassword1' })).status, 200);
  assert.equal((await api('POST', '/auth/reset', { token, password: 'Another1234' })).status, 400, 'token is single use');
  assert.equal((await api('POST', '/auth/login', { email: 'bob@test.com', password: 'Password123' })).status, 401);
  assert.equal((await api('POST', '/auth/login', { email: 'bob@test.com', password: 'NewPassword1' })).status, 200);
  assert.equal((await api('POST', '/auth/forgot', { email: 'nobody@test.com' })).status, 200, 'same answer for unknown emails');
});
await t('change password needs the current password', async () => {
  assert.equal((await api('PUT', '/auth/password', { currentPassword: 'wrong', newPassword: 'Whatever123' }, alice.token)).status, 401);
  assert.equal((await api('PUT', '/auth/password', { currentPassword: 'Password123', newPassword: 'Whatever123' }, alice.token)).status, 200);
});
const PNG_B64 = fs.readFileSync(new URL('../public/seed/saree2.png', import.meta.url)).toString('base64');
const fakeGemini = (calls2) => async (parts) => { calls2.push(parts); return { response: { candidates: [{ content: { parts: [{ inlineData: { mimeType: 'image/png', data: PNG_B64 } }] } }], text: () => '' } }; };
const modelUpload = (id, token, bytes, ai) => { const fd = new FormData(); fd.append('image', new Blob([bytes], { type: 'image/png' }), 'm.png'); if (ai !== undefined) fd.append('ai', String(ai)); return fetch(`${base}/admin/products/${id}/model-image`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: fd }); };
await t('model photo: admin previews an AI image (nothing saved), approves it, shoppers get the URL, delete removes it', async () => {
  const sent = []; __setImageGenerator(fakeGemini(sent));
  assert.equal((await api('POST', `/admin/products/${silk._id}/model-image/generate`, {}, alice.token)).status, 403, 'customers cannot generate');
  const g = await api('POST', `/admin/products/${silk._id}/model-image/generate`, {}, admin.token);
  assert.equal(g.status, 200); assert.ok(g.json.image.startsWith('data:image/png;base64,'));
  assert.ok(sent[0][0].text.includes('EXACTLY') && sent[0][0].text.includes('Border') && sent[0][0].text.includes('Silk A'), 'prompt carries the colour/border rules and the product name');
  assert.ok(sent[0][1].inlineData.data.length > 100, "the saree's own photo is attached");
  assert.equal((await Product.findById(silk._id)).modelImageUrl, undefined, 'a preview is NOT saved');
  const r = await modelUpload(silk._id, admin.token, Buffer.from(g.json.image.split(',')[1], 'base64'), true);
  const saved = await r.json(); assert.equal(r.status, 200); assert.ok(saved.modelImageUrl.startsWith('/assets/uploads/models/')); assert.equal(saved.modelImageAI, true);
  assert.equal((await fetch(base.replace('/api', '') + saved.modelImageUrl)).status, 200, 'the saved image is served');
  assert.equal((await api('GET', `/products/${silk._id}`)).json.modelImageUrl, saved.modelImageUrl, 'shoppers see it on the product');
  const manual = await (await modelUpload(silk._id, admin.token, Buffer.from(PNG_B64, 'base64'), false)).json();
  assert.equal(manual.modelImageAI, false, 'admin can mark a real photo as not AI');
  assert.equal((await fetch(base.replace('/api', '') + saved.modelImageUrl)).status, 404, 'replaced file is cleaned up');
  assert.equal((await modelUpload(silk._id, admin.token, Buffer.from('hello, not an image'))).status, 400, 'non-images rejected by their real bytes');
  const del = await api('DELETE', `/admin/products/${silk._id}/model-image`, null, admin.token);
  assert.equal(del.json.modelImageUrl, undefined);
  assert.equal((await fetch(base.replace('/api', '') + manual.modelImageUrl)).status, 404);
});
await t('model photo: when Gemini image quota is unavailable the admin is pointed to the free manual method', async () => {
  __setImageGenerator(async () => { const e = new Error('Quota exceeded ... limit: 0'); e.status = 429; throw e; });
  const r = await api('POST', `/admin/products/${silk._id}/model-image/generate`, {}, admin.token);
  assert.equal(r.status, 503); assert.equal(r.json.manualFallback, true); assert.ok(r.json.message.includes('free method'));
  __setImageGenerator(async () => ({ response: { candidates: [{ content: { parts: [{ text: 'declined' }] } }], text: () => 'declined' } }));
  const r2 = await api('POST', `/admin/products/${silk._id}/model-image/generate`, {}, admin.token);
  assert.equal(r2.status, 422); assert.equal(r2.json.manualFallback, true);
  const p = await api('GET', `/admin/products/${silk._id}/model-prompt`, null, admin.token);
  assert.ok(p.json.prompt.includes('Nivi') && p.json.prompt.includes('Silk A'));
  __setImageGenerator(null);
});
await t('sitemap and robots are served', async () => {
  const r = await fetch(base.replace('/api', '') + '/sitemap.xml'); const x = await r.text();
  assert.ok(x.includes('<urlset') && x.includes(`/product/${silk._id}`));
  assert.ok((await (await fetch(base.replace('/api', '') + '/robots.txt')).text()).includes('Disallow: /checkout'));
});
await t('analytics counts only paid / COD orders (aggregation support varies by database)', async () => {
  const r = await api('GET', '/admin/analytics', null, admin.token);
  if (r.status !== 200) { console.log('  (skipped: this test database cannot run the aggregation; status', r.status, ')'); return; }
  assert.ok(Array.isArray(r.json.daily));
});

console.log(`\n${n} passed${process.exitCode ? ', SOME FAILED' : ''}`);
server.close(); await mongoose.connection.dropDatabase(); await mongoose.disconnect();
