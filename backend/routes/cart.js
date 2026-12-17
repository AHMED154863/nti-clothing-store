const express = require('express');
const router = express.Router();
const { User, Product } = require('../models');
const { authRequired, customerOnly } = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');

router.use(authRequired, customerOnly);

// Builds the cart response: saved price vs current price, so the client can
// flag a price change (red = more expensive, green = cheaper).
async function buildCart(user) {
  const ids = user.cart.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: ids }, isDeleted: false });
  const byId = {};
  products.forEach((p) => (byId[String(p._id)] = p));
  const items = user.cart
    .filter((i) => byId[String(i.productId)])
    .map((i) => {
      const p = byId[String(i.productId)];
      const currentPrice = p.price;
      const savedPrice = i.price;
      return {
        productId: p._id,
        name: p.name,
        slug: p.slug,
        img: p.img,
        quantity: i.quantity,
        savedPrice,
        currentPrice,
        isPriceChanged: currentPrice !== savedPrice,
        isMoreExpensive: currentPrice > savedPrice,
        stock: p.stock,
        isAvailable: p.isAvailable,
        lineTotal: currentPrice * i.quantity
      };
    });
  const total = items.reduce((sum, i) => sum + i.lineTotal, 0);
  return { items, total };
}

// GET /api/cart
router.get('/', asyncHandler(async (req, res) => {
  res.json(await buildCart(req.user));
}, 'مش قادر أجيب السلة'));

// POST /api/cart/sync  { items: [{ productId, price, quantity }] }
// Merges the guest cart (localStorage) into the logged-in cart.
router.post('/sync', asyncHandler(async (req, res) => {
  const user = req.user;
  const incoming = Array.isArray(req.body.items) ? req.body.items : [];
  for (const raw of incoming) {
    if (!raw || !raw.productId) continue;
    const product = await Product.findOne({ _id: raw.productId, isDeleted: false });
    if (!product) continue;
    const quantity = Math.max(Number(raw.quantity) || 1, 1);
    // the guest price is the price at the time the item was added
    const price = Number(raw.price) >= 0 ? Number(raw.price) : product.price;
    const existing = user.cart.find((i) => String(i.productId) === String(raw.productId));
    if (existing) {
      existing.quantity += quantity;
    } else {
      user.cart.push({ productId: product._id, quantity, price });
    }
  }
  await user.save();
  res.json(await buildCart(user));
}, 'مش قادر أدمج السلة'));

// POST /api/cart/update  { productId, quantity }
router.post('/update', asyncHandler(async (req, res) => {
  const user = req.user;
  const { productId, quantity } = req.body;
  const index = user.cart.findIndex((i) => String(i.productId) === String(productId));
  if (index === -1) return res.status(404).json({ message: 'العنصر مش في السلة' });
  const qty = Number(quantity);
  if (!qty || qty < 1) user.cart.splice(index, 1);
  else user.cart[index].quantity = qty;
  await user.save();
  res.json(await buildCart(user));
}, 'مش قادر أعدّل السلة'));

// POST /api/cart/add  { productId, quantity }  (adds at the current price)
router.post('/add', asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;
  const product = await Product.findOne({ _id: productId, isDeleted: false });
  if (!product) return res.status(404).json({ message: 'المنتج مش موجود' });
  const user = req.user;
  const existing = user.cart.find((i) => String(i.productId) === String(productId));
  const qty = Math.max(Number(quantity) || 1, 1);
  if (existing) existing.quantity += qty;
  else user.cart.push({ productId: product._id, quantity: qty, price: product.price });
  await user.save();
  res.json(await buildCart(user));
}, 'مش قادر أضيف للسلة'));

// POST /api/cart/clear
router.post('/clear', asyncHandler(async (req, res) => {
  req.user.cart = [];
  await req.user.save();
  res.json({ items: [], total: 0 });
}, 'مش قادر أفضّي السلة'));

module.exports = router;
