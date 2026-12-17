const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const {
  Category,
  Subcategory,
  Product,
  Order,
  User,
  ContactMessage,
  FAQ,
  PageContent,
  SocialLink,
  slugify
} = require('../models');
const { authRequired, adminRequired } = require('../middleware/auth');

router.use(authRequired, adminRequired);

// ---------- image upload (multer) ----------
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = (path.extname(file.originalname) || '.jpg').toLowerCase();
    cb(null, `product-${Date.now()}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/^image\//.test(file.mimetype)) return cb(new Error('الملف لازم يكون صورة'));
    cb(null, true);
  }
});

// ---------- dashboard ----------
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

// ---------- orders ----------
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

// ---------- categories ----------
router.get('/categories', async (req, res) => {
  const categories = await Category.find({ isDeleted: false }).sort({ name: 1 });
  res.json({ categories });
});

router.post('/categories', async (req, res) => {
  try {
    const { name, isVisible } = req.body;
    if (!name) return res.status(400).json({ message: 'اسم القسم مطلوب' });
    const slug = slugify(req.body.slug || name);
    const exists = await Category.findOne({ slug });
    if (exists) return res.status(400).json({ message: 'فيه قسم بنفس الاسم' });
    const category = await Category.create({ name, slug, isVisible: isVisible !== false });
    res.status(201).json({ category });
  } catch (err) {
    res.status(400).json({ message: 'مش قادر أضيف القسم', error: err.message });
  }
});

router.put('/categories/:slug', async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug, isDeleted: false });
  if (!category) return res.status(404).json({ message: 'القسم مش موجود' });
  if (req.body.name) category.name = req.body.name;
  if (req.body.isVisible !== undefined) category.isVisible = Boolean(req.body.isVisible);
  if (req.body.slug) category.slug = slugify(req.body.slug);
  await category.save();
  res.json({ category });
});

// soft delete only
router.delete('/categories/:slug', async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug, isDeleted: false });
  if (!category) return res.status(404).json({ message: 'القسم مش موجود' });
  category.isDeleted = true;
  category.isVisible = false;
  await category.save();
  await Subcategory.updateMany({ category: category._id }, { isDeleted: true });
  await Product.updateMany(
    { subcategory: { $in: await Subcategory.find({ category: category._id }).select('_id') } },
    { isDeleted: true }
  );
  res.json({ message: 'القسم اتحذف' });
});

// ---------- subcategories ----------
router.get('/subcategories', async (req, res) => {
  const subcategories = await Subcategory.find({ isDeleted: false }).populate('category', 'name slug').sort({ name: 1 });
  res.json({ subcategories });
});

router.post('/subcategories', async (req, res) => {
  try {
    const { name, categorySlug } = req.body;
    if (!name || !categorySlug) return res.status(400).json({ message: 'الاسم والقسم مطلوبين' });
    const category = await Category.findOne({ slug: categorySlug, isDeleted: false });
    if (!category) return res.status(404).json({ message: 'القسم مش موجود' });
    const slug = slugify(req.body.slug || name);
    const exists = await Subcategory.findOne({ slug });
    if (exists) return res.status(400).json({ message: 'فيه قسم فرعي بنفس الاسم' });
    const subcategory = await Subcategory.create({ name, slug, category: category._id });
    res.status(201).json({ subcategory });
  } catch (err) {
    res.status(400).json({ message: 'مش قادر أضيف القسم الفرعي', error: err.message });
  }
});

router.put('/subcategories/:slug', async (req, res) => {
  const subcategory = await Subcategory.findOne({ slug: req.params.slug, isDeleted: false });
  if (!subcategory) return res.status(404).json({ message: 'القسم الفرعي مش موجود' });
  if (req.body.name) subcategory.name = req.body.name;
  if (req.body.categorySlug) {
    const category = await Category.findOne({ slug: req.body.categorySlug, isDeleted: false });
    if (category) subcategory.category = category._id;
  }
  if (req.body.slug) subcategory.slug = slugify(req.body.slug);
  await subcategory.save();
  res.json({ subcategory });
});

router.delete('/subcategories/:slug', async (req, res) => {
  const subcategory = await Subcategory.findOne({ slug: req.params.slug, isDeleted: false });
  if (!subcategory) return res.status(404).json({ message: 'القسم الفرعي مش موجود' });
  subcategory.isDeleted = true;
  await subcategory.save();
  await Product.updateMany({ subcategory: subcategory._id }, { isDeleted: true });
  res.json({ message: 'القسم الفرعي اتحذف' });
});

// ---------- products ----------
router.get('/products', async (req, res) => {
  const filter = { isDeleted: false };
  if (req.query.search) filter.name = new RegExp(String(req.query.search), 'i');
  const products = await Product.find(filter)
    .populate({ path: 'subcategory', populate: { path: 'category' } })
    .sort({ createdAt: -1 });
  res.json({ products });
});

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'مفيش صورة' });
  res.status(201).json({ img: `/uploads/${req.file.filename}` });
});

router.post('/products', async (req, res) => {
  try {
    const b = req.body;
    if (!b.name || b.price === undefined || !b.subcategorySlug) {
      return res.status(400).json({ message: 'الاسم والسعر والقسم الفرعي مطلوبين' });
    }
    const subcategory = await Subcategory.findOne({ slug: b.subcategorySlug, isDeleted: false });
    if (!subcategory) return res.status(404).json({ message: 'القسم الفرعي مش موجود' });
    const slug = slugify(b.slug || b.name);
    const exists = await Product.findOne({ slug });
    if (exists) return res.status(400).json({ message: 'فيه منتج بنفس الاسم' });
    const images = (Array.isArray(b.images) ? b.images : []).map((i) => String(i)).filter(Boolean);
    if (!images.length && b.img) images.push(b.img);
    if (!images.length) return res.status(400).json({ message: 'المنتج لازم يكون فيه صورة واحدة على الأقل' });
    const product = await Product.create({
      name: b.name,
      slug,
      description: b.description || '',
      img: images[0],
      images,
      price: Number(b.price),
      stock: Number(b.stock) || 0,
      isAvailable: b.isAvailable !== false,
      subcategory: subcategory._id,
      season: b.season || 'all',
      isNewArrival: Boolean(b.isNewArrival),
      isBestSeller: Boolean(b.isBestSeller)
    });
    res.status(201).json({ product });
  } catch (err) {
    res.status(400).json({ message: 'مش قادر أضيف المنتج', error: err.message });
  }
});

router.put('/products/:slug', async (req, res) => {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isDeleted: false });
    if (!product) return res.status(404).json({ message: 'المنتج مش موجود' });
    const b = req.body;
    if (b.name) product.name = b.name;
    if (b.slug) product.slug = slugify(b.slug);
    if (b.description !== undefined) product.description = b.description;
    if (b.images !== undefined) {
      const images = (Array.isArray(b.images) ? b.images : []).map((i) => String(i)).filter(Boolean);
      if (!images.length) {
        return res.status(400).json({ message: 'المنتج لازم يكون فيه صورة واحدة على الأقل' });
      }
      product.images = images;
      // the first image is what the cards and lists show
      product.img = images[0];
    } else if (b.img !== undefined) {
      product.img = b.img;
      if (!product.images || !product.images.length) product.images = [b.img];
      else product.images[0] = b.img;
    }
    // clearing the flag first, so an admin can also remove it by hand
    if (b.clearPriceChange) {
      product.previousPrice = null;
      product.priceChangedAt = null;
    }
    if (b.price !== undefined) {
      const nextPrice = Number(b.price);
      // the old price is remembered only when the price really changes, and the
      // next change replaces it, so the storefront flag always shows the last move
      if (nextPrice !== product.price) {
        product.previousPrice = product.price;
        product.priceChangedAt = new Date();
      }
      product.price = nextPrice;
    }
    if (b.stock !== undefined) product.stock = Number(b.stock);
    if (b.isAvailable !== undefined) product.isAvailable = Boolean(b.isAvailable);
    if (b.season) product.season = b.season;
    if (b.isNewArrival !== undefined) product.isNewArrival = Boolean(b.isNewArrival);
    if (b.isBestSeller !== undefined) product.isBestSeller = Boolean(b.isBestSeller);
    if (b.subcategorySlug) {
      const subcategory = await Subcategory.findOne({ slug: b.subcategorySlug, isDeleted: false });
      if (subcategory) product.subcategory = subcategory._id;
    }
    await product.save();
    res.json({ product });
  } catch (err) {
    res.status(400).json({ message: 'مش قادر أعدّل المنتج', error: err.message });
  }
});

router.delete('/products/:slug', async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isDeleted: false });
  if (!product) return res.status(404).json({ message: 'المنتج مش موجود' });
  product.isDeleted = true;
  await product.save();
  res.json({ message: 'المنتج اتحذف' });
});

// ---------- contact messages ----------
router.get('/messages', async (req, res) => {
  const messages = await ContactMessage.find().sort({ createdAt: -1 });
  res.json({ messages });
});

router.put('/messages/:id/status', async (req, res) => {
  const { status } = req.body;
  if (!['unseen', 'seen'].includes(status)) return res.status(400).json({ message: 'حالة غير معروفة' });
  const message = await ContactMessage.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!message) return res.status(404).json({ message: 'الرسالة مش موجودة' });
  res.json({ message });
});

// ---------- FAQ ----------
router.get('/faqs', async (req, res) => {
  const faqs = await FAQ.find({ isDeleted: false }).sort({ createdAt: 1 });
  res.json({ faqs });
});

router.post('/faqs', async (req, res) => {
  const { question, answer } = req.body;
  if (!question || !answer) return res.status(400).json({ message: 'السؤال والجواب مطلوبين' });
  const faq = await FAQ.create({ question, answer });
  res.status(201).json({ faq });
});

router.put('/faqs/:id', async (req, res) => {
  const faq = await FAQ.findById(req.params.id);
  if (!faq) return res.status(404).json({ message: 'السؤال مش موجود' });
  if (req.body.question) faq.question = req.body.question;
  if (req.body.answer) faq.answer = req.body.answer;
  await faq.save();
  res.json({ faq });
});

router.delete('/faqs/:id', async (req, res) => {
  const faq = await FAQ.findById(req.params.id);
  if (!faq) return res.status(404).json({ message: 'السؤال مش موجود' });
  faq.isDeleted = true;
  await faq.save();
  res.json({ message: 'السؤال اتحذف' });
});

// ---------- page content ----------
router.get('/pages', async (req, res) => {
  const pages = await PageContent.find().sort({ key: 1 });
  res.json({ pages });
});

router.post('/pages', async (req, res) => {
  const { key, title, content } = req.body;
  if (!key) return res.status(400).json({ message: 'المفتاح مطلوب' });
  const page = await PageContent.findOneAndUpdate(
    { key },
    { key, title: title || '', content: content || '' },
    { new: true, upsert: true }
  );
  res.json({ page });
});

router.put('/pages/:key', async (req, res) => {
  const page = await PageContent.findOneAndUpdate(
    { key: req.params.key },
    { title: req.body.title, content: req.body.content },
    { new: true }
  );
  if (!page) return res.status(404).json({ message: 'الصفحة مش موجودة' });
  res.json({ page });
});

// ---------- social links ----------
router.get('/social-links', async (req, res) => {
  const socialLinks = await SocialLink.find().sort({ platform: 1 });
  res.json({ socialLinks });
});

router.post('/social-links', async (req, res) => {
  const { platform, url } = req.body;
  if (!platform || !url) return res.status(400).json({ message: 'المنصة والرابط مطلوبين' });
  const socialLink = await SocialLink.create({ platform, url });
  res.status(201).json({ socialLink });
});

router.put('/social-links/:id', async (req, res) => {
  const socialLink = await SocialLink.findByIdAndUpdate(
    req.params.id,
    { platform: req.body.platform, url: req.body.url },
    { new: true }
  );
  if (!socialLink) return res.status(404).json({ message: 'الرابط مش موجود' });
  res.json({ socialLink });
});

// ---------- season switch ----------
// TODO: the specification leaves "how the current season is decided" open; for
// now this admin switch stores the value in PageContent (key: current-season).
router.put('/season', async (req, res) => {
  const { season } = req.body;
  if (!['winter', 'summer', 'all'].includes(season)) {
    return res.status(400).json({ message: 'موسم غير معروف' });
  }
  await PageContent.findOneAndUpdate(
    { key: 'current-season' },
    { key: 'current-season', title: 'الموسم الحالي', content: season },
    { upsert: true }
  );
  res.json({ season });
});

module.exports = router;
