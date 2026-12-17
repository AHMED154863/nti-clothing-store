const jwt = require('jsonwebtoken');
const { User } = require('../models');

// There is deliberately no built-in fallback secret: a secret committed to a
// repository lets anyone mint a valid token for any account. The app refuses to
// boot without JWT_SECRET, in every environment.
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SECRET is not set: export a long random value before starting the server');
}

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

function readToken(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
}

// Reads "Authorization: Bearer <token>" and attaches req.user when it is valid.
async function authRequired(req, res, next) {
  try {
    const token = readToken(req);
    if (!token) return res.status(401).json({ message: 'محتاج تسجل دخول الأول' });
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findOne({ _id: payload.id, isDeleted: false }).select('-password');
    if (!user) return res.status(401).json({ message: 'الحساب مش موجود' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'الجلسة انتهت، سجل دخول تاني' });
  }
}

// Same check without refusing anonymous callers: req.user is set when the token
// is valid and stays undefined when it is missing or stale. Used where the route
// itself decides how to answer a guest (checkout, for example).
async function optionalAuth(req, res, next) {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = await User.findOne({ _id: payload.id, isDeleted: false }).select('-password');
  } catch (err) {
    req.user = null;
  }
  next();
}

// Admin-only routes: the role is checked on the server, never only in the UI.
function adminRequired(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'الصفحة دي للأدمن بس' });
  }
  next();
}

// An admin account runs the store, it does not shop in it. Kept on the API so the
// rule holds even when the UI is bypassed.
function customerOnly(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    return res.status(403).json({ message: 'حساب الأدمن مش بيشتري من المتجر' });
  }
  next();
}

module.exports = { signToken, authRequired, optionalAuth, customerOnly, adminRequired, JWT_SECRET };
