// Every order and its status.
const express = require('express');
const router = express.Router();
const { Product, Order, User } = require('../../models');

router.get('/orders', async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  const orders = await Order.find(filter).sort({ createdAt: -1 }).populate('userId', 'name email phone');
  res.json({ orders });
});

router.put('/orders/:id/status', async (req, res) => {
  const { status } = req.body;
  const allowed = [
    'Pending',
    'Preparing',
    'Shipped',
    'Delivered',
    'Rejected',
    'Cancelled by Admin',
    'Cancelled by User',
    'Refund'
  ];
  if (!allowed.includes(status)) return res.status(400).json({ message: 'حالة غير معروفة' });
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'الطلب مش موجود' });
  // an admin cancellation puts the stock back
  if (status === 'Cancelled by Admin' && order.status !== 'Cancelled by Admin') {
    for (const item of order.items) {
      await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.quantity } });
    }
  }
  order.status = status;
  await order.save();
  res.json({ order });
});

module.exports = router;
