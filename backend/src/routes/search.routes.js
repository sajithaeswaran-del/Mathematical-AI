const express = require('express');
const { authenticate } = require('../middleware/auth');
const { Chat } = require('../models/Chat');
const { Formula } = require('../models/Misc');

const router = express.Router();

// GET /api/search?q=...  — search across chats and saved formulas
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ success: true, data: { chats: [], formulas: [] } });

    const [chats, formulas] = await Promise.all([
      Chat.find({ user: req.user._id, $text: { $search: q } }).limit(20),
      Formula.find({ user: req.user._id, $or: [{ name: new RegExp(q, 'i') }, { topic: new RegExp(q, 'i') }] }).limit(20),
    ]);

    res.json({ success: true, data: { chats, formulas } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
