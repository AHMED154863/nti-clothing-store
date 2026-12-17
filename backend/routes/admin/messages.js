// Messages sent from the contact form.
const express = require('express');
const router = express.Router();
const { ContactMessage } = require('../../models');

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

module.exports = router;
