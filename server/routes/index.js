import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import authRoutes from './authRoutes.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { chat } from '../controllers/chatController.js';
import { describeProduct } from '../controllers/aiController.js';
import { uploadModel, getModelPrompt, generateModelPhoto, saveModelPhoto, deleteModelPhoto } from '../controllers/modelImageController.js';
import { listProducts, getProduct, relatedProducts, createProduct, updateProduct, deleteProduct, upload } from '../controllers/productController.js';
import { createOrder, myOrders, getMyOrder, payOrder, cancelMyOrder, listOrders, updateOrderStatus, refundOrderAdmin } from '../controllers/orderController.js';
import { getConfig, verifyPayment } from '../controllers/paymentController.js';
import { barcodeSale } from '../controllers/stockController.js';
import { dashboard } from '../controllers/analyticsController.js';
import { getCart, addToCart, setCartQuantity, getWishlist, toggleWishlist } from '../controllers/cartController.js';
import { listSuppliers, createSupplier } from '../controllers/supplierController.js';

const router = Router();
const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });          // protects your Gemini quota
const orderLimiter = rateLimit({ windowMs: 60 * 60 * 1000, max: 30 });  // stops order spam / stock hoarding

router.use('/auth', authRoutes);

// PUBLIC (no login): browsing, details, chatbot, payment options
router.get('/products', listProducts);
router.get('/products/:id', getProduct);
router.get('/products/:id/related', relatedProducts);
router.post('/chat', aiLimiter, chat);
router.get('/payments/config', getConfig);

// CUSTOMER (login required)
router.get('/cart', protect, getCart);
router.post('/cart', protect, addToCart);
router.put('/cart', protect, setCartQuantity);
router.get('/wishlist', protect, getWishlist);
router.post('/wishlist/:productId', protect, toggleWishlist);
router.post('/orders', protect, orderLimiter, createOrder);
router.get('/orders/mine', protect, myOrders);
router.get('/orders/:id', protect, getMyOrder);
router.post('/orders/:id/pay', protect, orderLimiter, payOrder);
router.post('/orders/:id/cancel', protect, orderLimiter, cancelMyOrder);
router.post('/payments/verify', protect, orderLimiter, verifyPayment);
// NOTE: POST /payments/webhook is mounted in app.js (it needs the raw request body)

// ADMIN: protect FIRST (who are you?), adminOnly SECOND (are you allowed?)
const admin = Router();
admin.use(protect, adminOnly);
admin.post('/products', upload.single('image'), createProduct);
admin.put('/products/:id', upload.single('image'), updateProduct);
admin.delete('/products/:id', deleteProduct);
admin.post('/ai/describe', aiLimiter, upload.single('image'), describeProduct);
admin.get('/products/:id/model-prompt', getModelPrompt);
admin.post('/products/:id/model-image/generate', aiLimiter, generateModelPhoto);
admin.post('/products/:id/model-image', uploadModel.single('image'), saveModelPhoto);
admin.delete('/products/:id/model-image', deleteModelPhoto);
admin.post('/stock/barcode-sale', barcodeSale);
admin.get('/analytics', dashboard);
admin.get('/suppliers', listSuppliers);
admin.post('/suppliers', createSupplier);
admin.get('/orders', listOrders);
admin.patch('/orders/:id', updateOrderStatus);
admin.post('/orders/:id/refund', refundOrderAdmin);
router.use('/admin', admin);

export default router;
