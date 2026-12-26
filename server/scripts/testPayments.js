// Run: node scripts/testPayments.js   (no database, no network, no keys needed)
import assert from 'assert';
import crypto from 'crypto';
import { verifyPaymentSignature, verifyWebhookSignature, toPaise, safeEqual } from '../services/razorpay.js';
import { shippingFor, validateAddress, normalizePhone } from '../services/orderRules.js';

const hmac = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');

// 1. Checkout signature = HMAC(order_id|payment_id)
const sig = hmac('sekret', 'order_ABC|pay_XYZ');
assert.ok(verifyPaymentSignature({ orderId: 'order_ABC', paymentId: 'pay_XYZ', signature: sig }, 'sekret'));
assert.ok(!verifyPaymentSignature({ orderId: 'order_ABC', paymentId: 'pay_OTHER', signature: sig }, 'sekret'), 'different payment id must fail');
assert.ok(!verifyPaymentSignature({ orderId: 'order_ABC', paymentId: 'pay_XYZ', signature: sig }, 'wrong-secret'));
assert.ok(!verifyPaymentSignature({ orderId: 'order_ABC', paymentId: 'pay_XYZ', signature: '' }, 'sekret'));
assert.ok(!verifyPaymentSignature({ orderId: 'order_ABC', paymentId: 'pay_XYZ', signature: 'abc' }, 'sekret'), 'short signature must not throw');

// 2. Webhook signature over the raw bytes
const body = Buffer.from('{"event":"payment.captured"}');
assert.ok(verifyWebhookSignature(body, hmac('whsec', body), 'whsec'));
assert.ok(!verifyWebhookSignature(Buffer.from('{"event":"payment.captured" }'), hmac('whsec', body), 'whsec'), 'changed body must fail');
assert.ok(!verifyWebhookSignature(body, hmac('whsec', body), ''), 'no secret configured -> reject');
assert.ok(safeEqual('a', 'a') && !safeEqual('a', 'b'));

// 3. Rupees -> paise without floating point errors
assert.equal(toPaise(1999.99), 199999);
assert.equal(toPaise(14500), 1450000);
assert.equal(toPaise('1250'), 125000);

// 4. Shipping rules
assert.equal(shippingFor(1000, { fee: 0, freeAbove: 0 }), 0);
assert.equal(shippingFor(1000, { fee: 99, freeAbove: 0 }), 99);
assert.equal(shippingFor(2999, { fee: 99, freeAbove: 3000 }), 99);
assert.equal(shippingFor(3000, { fee: 99, freeAbove: 3000 }), 0);

// 5. Address + phone validation
assert.equal(normalizePhone('+91 98765-43210'), '9876543210');
assert.equal(normalizePhone('09876543210'), '9876543210');
assert.equal(normalizePhone('9123456789'), '9123456789', 'a 10-digit number starting with 91 must be left alone');
const good = validateAddress({ line1: '12 Gandhi Road', city: 'Coimbatore', state: 'Tamil Nadu', pincode: '641002', phone: '+91 98765 43210' });
assert.ok(good.ok); assert.equal(good.value.phone, '9876543210');
assert.ok(!validateAddress({ line1: 'x', city: 'a', state: '', pincode: '12345', phone: '12345' }).ok);
assert.ok(!validateAddress({ line1: '12 Gandhi Road', city: 'Coimbatore', state: 'TN', pincode: '012345', phone: '9876543210' }).ok, 'PIN cannot start with 0');
assert.equal(validateAddress({ line1: '12 Gandhi Road', city: 'Coimbatore', state: 'TN', pincode: '641002', phone: '5876543210' }).errors[0], 'Please enter a valid 10-digit mobile number.');
console.log('All payment + order rule tests passed');
