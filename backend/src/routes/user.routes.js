const express = require('express');
const { authenticate } = require('../middleware/auth');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();

router.get('/profile', authenticate, (req, res) => {
  res.json({ success: true, data: req.user.toSafeJSON() });
});

router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const allowed = ['name', 'level', 'avatar', 'preferences'];
    allowed.forEach((field) => {
      if (req.body[field] !== undefined) req.user[field] = req.body[field];
    });
    await req.user.save();
    res.json({ success: true, data: req.user.toSafeJSON() });
  } catch (err) {
    next(err);
  }
});

router.delete('/profile', authenticate, async (req, res, next) => {
  try {
    await User.findByIdAndDelete(req.user._id);
    res.json({ success: true, message: 'Account deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
