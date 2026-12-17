// Products, and the image upload they need.
const express = require('express');
const router = express.Router();
const { Subcategory, Product, slugify } = require('../../models');
const upload = require('./upload');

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

module.exports = router;
