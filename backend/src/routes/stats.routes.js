const express = require('express');
const { authenticate } = require('../middleware/auth');
const { Progress } = require('../models/Misc');

const router = express.Router();

// GET /api/stats/user
router.get('/user', authenticate, async (req, res, next) => {
  try {
    let progress = await Progress.findOne({ user: req.user._id });
    if (!progress) progress = await Progress.create({ user: req.user._id });
    res.json({ success: true, data: progress });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
