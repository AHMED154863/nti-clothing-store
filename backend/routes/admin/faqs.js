// The questions shown on the site.
const express = require('express');
const router = express.Router();
const { FAQ } = require('../../models');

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

module.exports = router;
