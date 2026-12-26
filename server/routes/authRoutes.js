import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/auth.js';
import { register, login, adminLogin, me, updateProfile, changePassword, forgotPassword, resetPassword } from '../controllers/authController.js';

const router = Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 }); // throttle brute-force: 20 attempts / 15 min / IP
router.post('/register', limiter, register);
router.post('/login', limiter, login);
router.post('/admin/login', limiter, adminLogin);
router.post('/forgot', limiter, forgotPassword);
router.post('/reset', limiter, resetPassword);
router.get('/me', protect, me);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, limiter, changePassword);
export default router;
