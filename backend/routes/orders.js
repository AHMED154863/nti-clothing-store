const express = require('express');
const router = express.Router();
const { Order, Product, User } = require('../models');
const { authRequired, optionalAuth, customerOnly } = require('../middleware/auth');
router.post('/', optionalAuth, customerOnly, async (req, res) => {
  const { items, address, phone } = req.body;
  if (!req.user) {
    return res.status(401).json({ message: 'سجل دخول الأول عشان تكمل الطلب' });
  }
  const userId = req.user._id;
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
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, stock: { $gte: quantity }, isDeleted: false },
        { $inc: { stock: -quantity } },
        { new: true }
      );
      if (!updated) {
        throw Object.assign(new Error(`الكمية المتاحة من «${product.name}» مش كافية`), { status: 400 });
      }
      decremented.push({ id: product._id, quantity });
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
      address: String(address),
      phone: String(phone),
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
    for (const d of decremented) {
      await Product.updateOne({ _id: d.id }, { $inc: { stock: d.quantity } });
    }
    res.status(err.status || 500).json({ message: err.message || 'حصل خطأ في الطلب' });
  }
});
router.get('/mine', authRequired, async (req, res) => {
  const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
});
router.post('/:id/cancel', authRequired, async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
  if (!order) return res.status(404).json({ message: 'الطلب مش موجود' });
  if (order.status !== 'Pending') {
    return res.status(400).json({ message: 'مش ممكن تلغي طلب بعد ما بدأ التحضير' });
  }
  order.status = 'Cancelled by User';
  await order.save();
  for (const item of order.items) {
    await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } });
  }
  res.json({ order });
});
module.exports = router;
