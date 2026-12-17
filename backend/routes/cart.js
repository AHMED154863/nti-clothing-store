const express = require('express');
const router = express.Router();
const { User, Product } = require('../models');
const { authRequired } = require('../middleware/auth');

// An admin account runs the store, it does not shop in it. The block is here, on
// the API, so it holds even if the UI is bypassed.
function customerOnly(req, res, next) {
  if (req.user && req.user.role === 'admin') {
    return res.status(403).json({ message: 'حساب الأدمن مش بيشتري من المتجر' });
  }
  next();
}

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
router.get('/', async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json(await buildCart(user));
});

// POST /api/cart/sync  { items: [{ productId, price, quantity }] }
// Merges the guest cart (localStorage) into the logged-in cart.
router.post('/sync', async (req, res) => {
  const user = await User.findById(req.user._id);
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
});

// POST /api/cart/update  { productId, quantity }
router.post('/update', async (req, res) => {
  const user = await User.findById(req.user._id);
  const { productId, quantity } = req.body;
  const index = user.cart.findIndex((i) => String(i.productId) === String(productId));
  if (index === -1) return res.status(404).json({ message: 'العنصر مش في السلة' });
  const qty = Number(quantity);
  if (!qty || qty < 1) user.cart.splice(index, 1);
  else user.cart[index].quantity = qty;
  await user.save();
  res.json(await buildCart(user));
});

// POST /api/cart/add  { productId, quantity }  (adds at the current price)
router.post('/add', async (req, res) => {
  const { productId, quantity } = req.body;
  const product = await Product.findOne({ _id: productId, isDeleted: false });
  if (!product) return res.status(404).json({ message: 'المنتج مش موجود' });
  const user = await User.findById(req.user._id);
  const existing = user.cart.find((i) => String(i.productId) === String(productId));
  const qty = Math.max(Number(quantity) || 1, 1);
  if (existing) existing.quantity += qty;
  else user.cart.push({ productId: product._id, quantity: qty, price: product.price });
  await user.save();
  res.json(await buildCart(user));
});

// POST /api/cart/clear
router.post('/clear', async (req, res) => {
  const user = await User.findById(req.user._id);
  user.cart = [];
  await user.save();
  res.json({ items: [], total: 0 });
});

module.exports = router;
