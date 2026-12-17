// Dashboard counters: what the admin home shows.
const express = require('express');
const router = express.Router();
const { Product, Order, User, ContactMessage } = require('../../models');

router.get('/stats', async (req, res) => {
  const [
    newOrders,
    unseenMessages,
    productsCount,
    usersCount,
    ordersCount,
    latestOrders,
    revenue
  ] = await Promise.all([
    Order.countDocuments({ status: 'Pending' }),
    ContactMessage.countDocuments({ status: 'unseen' }),
    Product.countDocuments({ isDeleted: false }),
    User.countDocuments({ isDeleted: false }),
    Order.countDocuments(),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('userId', 'name email phone'),
    Order.aggregate([
      { $match: { status: { $in: ['Delivered', 'Shipped', 'Preparing', 'Pending'] } } },
      { $group: { _id: null, total: { $sum: '$total' } } }
    ])
  ]);
  res.json({
    newOrders,
    unseenMessages,
    productsCount,
    usersCount,
    ordersCount,
    revenue: revenue[0]?.total || 0,
    latestOrders
  });
});

module.exports = router;
