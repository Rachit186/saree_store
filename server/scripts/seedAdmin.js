// Usage: node scripts/seedAdmin.js "Owner Name" owner@shop.com StrongPassword123
// Creates (or promotes) an admin using the SAME salt+pepper pipeline as registration.
import 'dotenv/config';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password || password.length < 8) {
  console.error('Usage: node scripts/seedAdmin.js "Name" email password(8+ chars)');
  process.exit(1);
}
await mongoose.connect(process.env.MONGO_URI);
const pepper = crypto.createHmac('sha256', process.env.PEPPER).update(password).digest('hex');
const passwordHash = await bcrypt.hash(pepper, Number(process.env.BCRYPT_SALT_ROUNDS) || 12);
await User.updateOne({ email: email.toLowerCase() }, { $set: { name, passwordHash, role: 'admin' } }, { upsert: true });
console.log('Admin ready:', email);
await mongoose.disconnect();
