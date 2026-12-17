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

// Reads "Authorization: Bearer <token>" and attaches req.user when it is valid.
async function authRequired(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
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

function adminRequired(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'الصفحة دي للأدمن بس' });
  }
  next();
}

module.exports = { signToken, authRequired, adminRequired, JWT_SECRET };
