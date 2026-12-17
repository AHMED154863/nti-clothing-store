// Editable page text, plus the season switch.
const express = require('express');
const router = express.Router();
const { PageContent } = require('../../models');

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

module.exports = router;
