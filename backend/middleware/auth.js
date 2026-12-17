const jwt = require('jsonwebtoken');
const { User } = require('../models');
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
function adminRequired(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'الصفحة دي للأدمن بس' });
  }
  next();
}
function customerOnly(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    return res.status(403).json({ message: 'حساب الأدمن مش بيشتري من المتجر' });
  }
  next();
}
module.exports = { signToken, authRequired, optionalAuth, customerOnly, adminRequired, JWT_SECRET };
