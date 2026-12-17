// The social links in the footer.
const express = require('express');
const router = express.Router();
const { SocialLink } = require('../../models');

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

module.exports = router;
