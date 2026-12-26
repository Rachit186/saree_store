import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sendMail } from '../services/mailer.js';

/**
 * SALT + PEPPER, explained
 * - SALT: random value bcrypt generates PER PASSWORD and stores inside the hash string (defeats rainbow tables).
 * - PEPPER: ONE secret for the whole app, kept in .env (not the database). If the DB leaks but the server env does not,
 *   attackers cannot even start cracking.
 * We apply the pepper with HMAC-SHA256 (not string concatenation) because bcrypt silently truncates input at 72 bytes.
 */
const applyPepper = (plain) => crypto.createHmac('sha256', process.env.PEPPER).update(plain).digest('hex');
export const hashPassword = (plain) => bcrypt.hash(applyPepper(plain), Number(process.env.BCRYPT_SALT_ROUNDS) || 12);
const checkPassword = (plain, hash) => bcrypt.compare(applyPepper(plain || ''), hash);

const signToken = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });
const validPassword = (p) => typeof p === 'string' && p.length >= 8 && p.length <= 200;

// POST /api/auth/register
export async function register(req, res) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !validPassword(password)) return res.status(400).json({ message: 'Name, email and a password of 8+ characters are required.' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'That email is already registered.' });
    // role is NEVER taken from req.body (otherwise anyone could register as admin).
    const user = await User.create({ name: String(name).trim().slice(0, 80), email, passwordHash: await hashPassword(password) });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch { res.status(500).json({ message: 'Registration failed.' }); }
}

// POST /api/auth/login
export async function login(req, res) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+passwordHash');
    // Same vague message for "no such user" and "wrong password" => prevents account enumeration.
    if (!user || !(await checkPassword(password, user.passwordHash))) return res.status(401).json({ message: 'Invalid email or password.' });
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch { res.status(500).json({ message: 'Login failed.' }); }
}

// POST /api/auth/admin/login : same checks, but ONLY admins get a token (used by the separate admin portal).
export async function adminLogin(req, res) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() }).select('+passwordHash');
    if (!user || !(await checkPassword(password, user.passwordHash)) || user.role !== 'admin') return res.status(401).json({ message: 'Invalid admin credentials.' });
    res.json({ token: signToken(user), user: publicUser(user) });
  } catch { res.status(500).json({ message: 'Login failed.' }); }
}

// GET /api/auth/me
export const me = (req, res) => res.json(publicUser(req.user));

// PUT /api/auth/profile  body: { name }
export async function updateProfile(req, res) {
  const name = String(req.body.name || '').trim().slice(0, 80);
  if (name.length < 2) return res.status(400).json({ message: 'Please enter your name.' });
  req.user.name = name; await req.user.save();
  res.json(publicUser(req.user));
}

// PUT /api/auth/password  body: { currentPassword, newPassword }
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (!validPassword(newPassword)) return res.status(400).json({ message: 'New password must be at least 8 characters.' });
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!(await checkPassword(currentPassword, user.passwordHash))) return res.status(401).json({ message: 'Your current password is not correct.' });
  user.passwordHash = await hashPassword(newPassword); await user.save();
  res.json({ message: 'Password updated.' });
}

/**
 * POST /api/auth/forgot  body: { email }
 * Always answers the same way (so nobody can discover which emails are registered).
 * We email a random token; only its SHA-256 hash is stored, and it expires in 1 hour.
 */
export async function forgotPassword(req, res) {
  const reply = { message: 'If that email is registered, a reset link is on its way.' };
  try {
    const user = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      user.resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
      user.resetTokenExpires = new Date(Date.now() + 3600 * 1000);
      await user.save();
      const base = process.env.SITE_URL || process.env.CLIENT_URL || '';
      await sendMail({ to: user.email, subject: 'Reset your password', text: `Hi ${user.name},\n\nUse this link within 1 hour to choose a new password:\n${base}/reset-password?token=${token}\n\nIf you did not ask for this, you can ignore this email.` });
    }
  } catch (e) { console.error('forgotPassword error:', e.message); }
  res.json(reply);
}

// POST /api/auth/reset  body: { token, password }
export async function resetPassword(req, res) {
  const { token, password } = req.body;
  if (!token || !validPassword(password)) return res.status(400).json({ message: 'Password must be at least 8 characters.' });
  const hash = crypto.createHash('sha256').update(String(token)).digest('hex');
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } }).select('+resetTokenHash +resetTokenExpires');
  if (!user) return res.status(400).json({ message: 'This reset link is invalid or has expired. Please request a new one.' });
  user.passwordHash = await hashPassword(password);
  user.resetTokenHash = undefined; user.resetTokenExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can log in now.' });
}
