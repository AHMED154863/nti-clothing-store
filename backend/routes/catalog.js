const express = require('express');
const router = express.Router();
const { Category, Subcategory, Product, PageContent, SocialLink, FAQ } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

const SEASON_KEY = 'current-season';
// TODO: the specification does not say how the current season is decided, so for
// now an admin switch stores it in PageContent (key: current-season) and the
// storefront uses it only as an optional filter.
async function getCurrentSeason() {
  const doc = await PageContent.findOne({ key: SEASON_KEY });
  return doc && ['winter', 'summer', 'all'].includes(doc.content) ? doc.content : 'all';
}

// GET /api/categories
router.get('/categories', asyncHandler(async (req, res) => {
  const categories = await Category.find({ isDeleted: false, isVisible: true }).sort({ name: 1 });
  const counts = await Subcategory.aggregate([
    { $match: { isDeleted: false } },
    { $group: { _id: '$category', count: { $sum: 1 } } }
  ]);
  const map = {};
  counts.forEach((c) => (map[String(c._id)] = c.count));
  res.json({
    categories: categories.map((c) => ({
      _id: c._id,
      name: c.name,
      slug: c.slug,
      subcategoriesCount: map[String(c._id)] || 0
    }))
  });
}));

// GET /api/categories/:slug
router.get('/categories/:slug', asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug, isDeleted: false, isVisible: true });
  if (!category) return res.status(404).json({ message: 'القسم مش موجود' });
  const subcategories = await Subcategory.find({ category: category._id, isDeleted: false }).sort({ name: 1 });
  res.json({
    category: { _id: category._id, name: category.name, slug: category.slug },
    subcategories: subcategories.map((s) => ({ _id: s._id, name: s.name, slug: s.slug }))
  });
}));

// GET /api/subcategories/:slug
router.get('/subcategories/:slug', asyncHandler(async (req, res) => {
  const subcategory = await Subcategory.findOne({ slug: req.params.slug, isDeleted: false }).populate('category');
  if (!subcategory) return res.status(404).json({ message: 'القسم الفرعي مش موجود' });
  res.json({
    subcategory: {
      _id: subcategory._id,
      name: subcategory.name,
      slug: subcategory.slug,
      category: subcategory.category
        ? { name: subcategory.category.name, slug: subcategory.category.slug }
        : null
    }
  });
}));

// GET /api/products  (?search= &category=slug &subcategory=slug &season= &sort= &page= &limit=)
router.get('/products', asyncHandler(async (req, res) => {
  const { search, category, subcategory, season, sort, page = 1, limit = 9, newArrival, bestSeller, ids } = req.query;
  const filter = { isDeleted: false };
  // the guest cart lives in localStorage, so it asks for its products by id to
  // show the current price next to the saved one
  if (ids) {
    const list = String(ids)
      .split(',')
      .filter((id) => id && /^[a-f0-9]{24}$/i.test(id));
    filter._id = { $in: list };
  }
  // TODO: the specification only requires search on name and description; extra
  // filters (category, subcategory, season) were added because the storefront
  // needs browsable listings. Tell me if the instructor wants search only.
  if (search && String(search).trim()) {
    const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { description: rx }];
  }
  if (subcategory) {
    const sub = await Subcategory.findOne({ slug: subcategory, isDeleted: false });
    if (!sub) return res.json({ products: [], total: 0, page: 1, pages: 0 });
    filter.subcategory = sub._id;
  } else if (category) {
    const cat = await Category.findOne({ slug: category, isDeleted: false });
    if (!cat) return res.json({ products: [], total: 0, page: 1, pages: 0 });
    const subs = await Subcategory.find({ category: cat._id, isDeleted: false }).select('_id');
    filter.subcategory = { $in: subs.map((s) => s._id) };
  }
  if (season && ['winter', 'summer', 'all'].includes(season)) filter.season = season;
  if (newArrival === 'true') filter.isNewArrival = true;
  if (bestSeller === 'true') filter.isBestSeller = true;

  const sortMap = {
    newest: { createdAt: -1 },
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    name: { name: 1 }
  };
  const perPage = Math.min(Number(limit) || 9, 48);
  const currentPage = Math.max(Number(page) || 1, 1);
  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .populate({ path: 'subcategory', populate: { path: 'category' } })
    .sort(sortMap[sort] || { createdAt: -1 })
    .skip((currentPage - 1) * perPage)
    .limit(perPage);

  res.json({
    products: products.map((p) => ({
      _id: p._id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      img: p.img,
      price: p.price,
      // the price before the last change, so the card and the product page can
      // flag that the price went up or down
      previousPrice: p.previousPrice === undefined ? null : p.previousPrice,
      priceChangedAt: p.priceChangedAt || null,
      stock: p.stock,
      isAvailable: p.isAvailable,
      season: p.season,
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      subcategory: p.subcategory
        ? {
            name: p.subcategory.name,
            slug: p.subcategory.slug,
            category: p.subcategory.category
              ? { name: p.subcategory.category.name, slug: p.subcategory.category.slug }
              : null
          }
        : null
    })),
    total,
    page: currentPage,
    pages: Math.ceil(total / perPage) || 0
  });
}));

// GET /api/products/suggest?q=  (typeahead for the search box)
// Matches name and description exactly like the search does, and stays small so
// the dropdown feels instant. Registered before /products/:slug on purpose.
router.get('/products/suggest', asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) return res.json({ query: q, total: 0, products: [] });
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const filter = { isDeleted: false, $or: [{ name: rx }, { description: rx }] };
  const [products, total] = await Promise.all([
    Product.find(filter).select('name slug img price stock').sort({ name: 1 }).limit(6),
    Product.countDocuments(filter)
  ]);
  res.json({
    query: q,
    total,
    products: products.map((p) => ({
      _id: p._id,
      name: p.name,
      slug: p.slug,
      img: p.img,
      price: p.price,
      stock: p.stock
    }))
  });
}));

// GET /api/products/:slug
router.get('/products/:slug', asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isDeleted: false }).populate({
    path: 'subcategory',
    populate: { path: 'category' }
  });
  if (!product) return res.status(404).json({ message: 'المنتج مش موجود' });
  const related = await Product.find({
    subcategory: product.subcategory?._id,
    _id: { $ne: product._id },
    isDeleted: false
  })
    .limit(4)
    .select('name slug img price previousPrice priceChangedAt stock');
  res.json({
    product: {
      _id: product._id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      img: product.img,
      // the gallery; a product with a single image still returns one entry
      images:
        product.images && product.images.length
          ? product.images
          : product.img
            ? [product.img]
            : [],
      price: product.price,
      previousPrice: product.previousPrice === undefined ? null : product.previousPrice,
      priceChangedAt: product.priceChangedAt || null,
      stock: product.stock,
      isAvailable: product.isAvailable,
      season: product.season,
      isNewArrival: product.isNewArrival,
      isBestSeller: product.isBestSeller,
      subcategory: product.subcategory
        ? {
            name: product.subcategory.name,
            slug: product.subcategory.slug,
            category: product.subcategory.category
              ? { name: product.subcategory.category.name, slug: product.subcategory.category.slug }
              : null
          }
        : null
    },
    related
  });
}));

// GET /api/home  (everything the home page needs, all from MongoDB)
router.get('/home', asyncHandler(async (req, res) => {
  const season = await getCurrentSeason();
  const [page, newArrivals, bestSellers, socialLinks, faqs] = await Promise.all([
    PageContent.findOne({ key: 'home' }),
    Product.find({ isDeleted: false, isNewArrival: true }).sort({ createdAt: -1 }).limit(4),
    Product.find({ isDeleted: false, isBestSeller: true }).sort({ createdAt: -1 }).limit(4),
    SocialLink.find().sort({ platform: 1 }),
    FAQ.find({ isDeleted: false }).limit(5)
  ]);
  res.json({
    page: page ? { title: page.title, content: page.content } : { title: '', content: '' },
    currentSeason: season,
    newArrivals,
    bestSellers,
    socialLinks,
    faqs
  });
}));

module.exports = router;
