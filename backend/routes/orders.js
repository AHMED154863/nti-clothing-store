const express = require('express');
const router = express.Router();
const { Order, Product, User } = require('../models');
const { authRequired } = require('../middleware/auth');

// POST /api/orders
// Requires a signed-in customer. A guest cart is merged into the account on login.
router.post('/', async (req, res) => {
  const { items, address, phone } = req.body;
  // An order needs a signed-in customer: a guest cart lives in the browser, so
  // checkout has to happen after the cart is merged into an account. The refusal
  // is here, on the API, and happens before any stock is touched.
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ message: 'سجل دخول الأول عشان تكمل الطلب' });
  }
  let account = null;
  try {
    const jwt = require('jsonwebtoken');
    const { JWT_SECRET } = require('../middleware/auth');
    const payload = jwt.verify(token, JWT_SECRET);
    account = await User.findOne({ _id: payload.id, isDeleted: false }).select('role');
  } catch (e) {
    account = null;
  }
  if (!account) {
    return res.status(401).json({ message: 'الجلسة انتهت، سجل دخول تاني' });
  }
  if (account.role === 'admin') {
    return res.status(403).json({ message: 'حساب الأدمن مش بيشتري من المتجر' });
  }
  const userId = account._id;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: 'السلة فاضية' });
  }
  if (!address || !String(address).trim()) {
    return res.status(400).json({ message: 'العنوان مطلوب' });
  }
  if (!phone || !String(phone).trim()) {
    return res.status(400).json({ message: 'رقم الموبايل مطلوب' });
  }

  const decremented = [];
  try {
    const orderItems = [];
    let total = 0;
    for (const raw of items) {
      const quantity = Math.max(Number(raw.quantity) || 1, 1);
      const product = await Product.findOne({ _id: raw.productId, isDeleted: false });
      if (!product) {
        throw Object.assign(new Error('منتج في السلة مش موجود'), { status: 400 });
      }
      if (!product.isAvailable) {
        throw Object.assign(new Error(`«${product.name}» مش متاح حالياً`), { status: 400 });
      }
      // Stock is only decremented on a successful purchase, and adding to the
      // cart never reserved anything, so the check happens here.
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: quantity }, isDeleted: false },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      if (!updated) {
        throw Object.assign(new Error(`الكمية المتاحة من «${product.name}» مش كافية`), { status: 400 });
      }
      decremented.push({ id: product._id, quantity });
      // price snapshot at purchase time
      orderItems.push({
        productId: product._id,
        name: product.name,
        quantity,
        price: product.price
      });
      total += product.price * quantity;
    }

    const order = await Order.create({
      userId,
      items: orderItems,
      address: String(address), // snapshot, always a String
      phone: String(phone), // snapshot, always a String
      total,
      status: 'Pending'
    });

    if (userId) {
      const user = await User.findById(userId);
      if (user) {
        user.cart = [];
        await user.save();
      }
    }
    res.status(201).json({ order });
  } catch (err) {
    // put the stock back if any line failed
    for (const d of decremented) {
      await Product.updateOne({ _id: d.id }, { $inc: { stock: d.quantity } });
    }
    res.status(err.status || 500).json({ message: err.message || 'حصل خطأ في الطلب' });
  }
});

// GET /api/orders/mine
router.get('/mine', authRequired, async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
});

// POST /api/orders/:id/cancel  (the customer cancels their own pending order)
router.post('/:id/cancel', authRequired, async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
  if (!order) return res.status(404).json({ message: 'الطلب مش موجود' });
  if (order.status !== 'Pending') {
    return res.status(400).json({ message: 'مش ممكن تلغي طلب بعد ما بدأ التحضير' });
  }
  order.status = 'Cancelled by User';
  await order.save();
  // cancelled orders put the stock back
  for (const item of order.items) {
    await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } });
  }
  res.json({ order });
});

module.exports = router;
