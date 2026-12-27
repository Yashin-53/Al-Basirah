import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// only these can be set by the user (never role or blocked)
const profile = ({ name, country, address, email, phone } = {}) => ({ name, country, address, email, phone });
const fail = (res, message) => res.status(400).json({ message });
const session = (res, user) => {
  const { password, ...safe } = user.toObject();
  res.json({ user: safe, token: jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' }) });
};

export async function register(req, res) {
  const { username, password = '' } = req.body ?? {};
  if (String(password).length < 8) return fail(res, 'Password needs at least 8 characters');
  const user = await User.create({ ...profile(req.body), username, password: await bcrypt.hash(String(password), 10) });
  session(res, user);
}

export async function login(req, res) {
  const { username = '', password = '' } = req.body ?? {};
  const user = await User.findOne({ username: String(username).toLowerCase() }).select('+password');
  if (!user || !(await bcrypt.compare(String(password), user.password))) return fail(res, 'Wrong username or password');
  if (user.blocked) return fail(res, 'Your account is blocked');
  session(res, user);
}

export const me = (req, res) => res.json(req.user);

export async function updateMe(req, res) {
  req.user.set(profile(req.body));
  if (req.body.password) {
    if (req.body.password.length < 8) return fail(res, 'Password needs at least 8 characters');
    req.user.password = await bcrypt.hash(String(req.body.password), 10);
  }
  await req.user.save();
  const { password, ...safe } = req.user.toObject();
  res.json(safe);
}
