import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/** protect: requires a valid JWT in "Authorization: Bearer <token>". Attaches req.user. */
export async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Please log in first.' });
  try {
    // verify() checks the signature AND expiry using JWT_SECRET.
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    // Re-load the user so deleted/demoted accounts lose access immediately.
    const user = await User.findById(id).select('-cart');
    if (!user) return res.status(401).json({ message: 'Account no longer exists.' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Session expired. Please log in again.' });
  }
}

/** adminOnly: must run AFTER protect. Role is read from the DB, never from the client. */
export function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ message: 'Admins only.' });
  next();
}
