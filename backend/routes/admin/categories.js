// Categories and subcategories. Delete is soft: it only sets isDeleted.
const express = require('express');
const router = express.Router();
const { Category, Subcategory, Product, slugify } = require('../../models');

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

module.exports = router;
