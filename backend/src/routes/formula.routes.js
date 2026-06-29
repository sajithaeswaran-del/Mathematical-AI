const express = require('express');
const { authenticate } = require('../middleware/auth');
const { Formula } = require('../models/Misc');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();

// GET /api/formulas/:messageId  — Digital Formula view data for a given AI message
router.get('/:messageId', authenticate, async (req, res, next) => {
  try {
    const formula = await Formula.findOne({ message: req.params.messageId, user: req.user._id });
    if (!formula) throw new ApiError(404, 'Formula not found for this message');
    res.json({ success: true, data: formula });
  } catch (err) {
    next(err);
  }
});

// GET /api/formulas  — all saved formulas for the user (formula sheet)
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { topic } = req.query;
    const filter = { user: req.user._id };
    if (topic) filter.topic = topic;
    const formulas = await Formula.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: formulas });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
