const express = require('express');
const bcrypt = require('bcrypt');
const router = express.Router();
const { User } = require('../models');
const { signToken, authRequired } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

const publicUser = (u) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  addresses: u.addresses
});

// POST /api/auth/register
router.post('/register', asyncHandler(async (req, res) => {
    const { name, email, phone, password } = req.body;
    if (!name || !email || !phone || !password) {
      return res.status(400).json({ message: 'كل الحقول مطلوبة' });
    }
    if (String(phone).length < 8) {
      return res.status(400).json({ message: 'رقم الموبايل مش صحيح' });
    }
    const exists = await User.findOne({ email: String(email).toLowerCase() });
    if (exists) return res.status(400).json({ message: 'الإيميل ده مسجل قبل كده' });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      phone: String(phone),
      password: hash,
      role: 'user'
    });
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
}, 'حصل خطأ في التسجيل'));

// POST /api/auth/login
router.post('/login', asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email: String(email || '').toLowerCase(), isDeleted: false });
    if (!user) return res.status(401).json({ message: 'الإيميل أو كلمة السر غلط' });
    const ok = await bcrypt.compare(String(password || ''), user.password);
    if (!ok) return res.status(401).json({ message: 'الإيميل أو كلمة السر غلط' });
    res.json({ token: signToken(user), user: publicUser(user) });
}, 'حصل خطأ في الدخول'));

// GET /api/auth/me
router.get('/me', authRequired, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// PUT /api/auth/profile  (name, phone)
router.put('/profile', authRequired, asyncHandler(async (req, res) => {
    const { name, phone } = req.body;
    const user = await User.findById(req.user._id);
    if (name) user.name = name;
    if (phone !== undefined) user.phone = String(phone); // phone is always a String
    await user.save();
    res.json({ user: publicUser(user) });
}, 'مش قادر أحدّث البيانات'));

// PUT /api/auth/password
router.put('/password', authRequired, asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    const ok = await bcrypt.compare(String(currentPassword || ''), user.password);
    if (!ok) return res.status(400).json({ message: 'كلمة السر الحالية غلط' });
    user.password = await bcrypt.hash(String(newPassword), 10);
    await user.save();
    res.json({ message: 'كلمة السر اتغيرت' });
}, 'مش قادر أغيّر كلمة السر'));

// POST /api/auth/addresses
router.post('/addresses', authRequired, asyncHandler(async (req, res) => {
    const { street, apartment, isDefault } = req.body;
    if (!street) return res.status(400).json({ message: 'الشارع مطلوب' });
    const user = await User.findById(req.user._id);
    if (isDefault) user.addresses.forEach((a) => (a.isDefault = false));
    user.addresses.push({
      street: String(street),
      apartment: String(apartment || ''),
      isDefault: Boolean(isDefault) || user.addresses.length === 0
    });
    await user.save();
    res.status(201).json({ addresses: user.addresses });
}, 'مش قادر أضيف العنوان'));

// PUT /api/auth/addresses/:addressId
router.put('/addresses/:addressId', authRequired, asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    const address = user.addresses.id(req.params.addressId);
    if (!address) return res.status(404).json({ message: 'العنوان مش موجود' });
    const { street, apartment, isDefault } = req.body;
    if (street !== undefined) address.street = String(street);
    if (apartment !== undefined) address.apartment = String(apartment);
    if (isDefault) {
      user.addresses.forEach((a) => (a.isDefault = false));
      address.isDefault = true;
    }
    await user.save();
    res.json({ addresses: user.addresses });
}, 'مش قادر أعدّل العنوان'));

module.exports = router;
