import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function protect(req, res, next) {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(id);
  } catch { /* handled below */ }
  if (!req.user) return res.status(401).json({ message: 'Please log in' });
  if (req.user.blocked) return res.status(403).json({ message: 'Your account is blocked' });
  next();
}

export const adminOnly = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ message: 'Admin only' });
