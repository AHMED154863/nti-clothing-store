const express = require('express');
const router = express.Router();
const { FAQ, PageContent, SocialLink, ContactMessage } = require('../models');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/faqs
router.get('/faqs', asyncHandler(async (req, res) => {
  const faqs = await FAQ.find({ isDeleted: false }).sort({ createdAt: 1 });
  res.json({ faqs });
}));

// GET /api/pages/:key
router.get('/pages/:key', asyncHandler(async (req, res) => {
  const page = await PageContent.findOne({ key: req.params.key });
  if (!page) return res.status(404).json({ message: 'الصفحة مش موجودة' });
  res.json({ page });
}));

// GET /api/social-links
router.get('/social-links', asyncHandler(async (req, res) => {
  const socialLinks = await SocialLink.find().sort({ platform: 1 });
  res.json({ socialLinks });
}));

// POST /api/contact
router.post('/contact', async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    if (!name || !email || !message) {
      return res.status(400).json({ message: 'الاسم والإيميل والرسالة مطلوبين' });
    }
    await ContactMessage.create({ name, email, phone: String(phone || ''), message, status: 'unseen' });
    res.status(201).json({ message: 'وصلتنا رسالتك، هنرد عليك قريب' });
  } catch (err) {
    res.status(400).json({ message: 'مش قادر أبعت الرسالة', error: err.message });
  }
});

module.exports = router;
