import mongoose from 'mongoose';

/**
 * Connects to MongoDB Atlas.
 * SECURITY: the URI lives only in .env (never in source). Atlas encrypts traffic
 * with TLS by default, and you should restrict "Network Access" to known IPs.
 * We exit on failure: an API without a database is useless, and a process
 * manager (PM2/Docker) can then restart it cleanly.
 */
export default async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  }
}
