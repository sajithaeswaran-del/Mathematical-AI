const express = require('express');
const { authenticate } = require('../middleware/auth');
const Recording = require('../models/Recording');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();

// POST /api/record/start  { chatId?, title?, topic? }
router.post('/start', authenticate, async (req, res, next) => {
  try {
    const { chatId, title, topic } = req.body;
    const rec = await Recording.create({
      user: req.user._id,
      chat: chatId,
      title,
      topic,
      status: 'recording',
      startedAt: new Date(),
    });
    res.status(201).json({ success: true, data: rec });
  } catch (err) {
    next(err);
  }
});

// POST /api/record/pause/:id  (status flag only — actual media capture happens client-side)
router.post('/pause/:id', authenticate, async (req, res, next) => {
  try {
    const rec = await Recording.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { status: 'processing' },
      { new: true }
    );
    if (!rec) throw new ApiError(404, 'Recording not found');
    res.json({ success: true, data: rec });
  } catch (err) {
    next(err);
  }
});

// POST /api/record/save/:id  { fileUrl, durationSeconds }
// In production, the client uploads the captured media to S3/Firebase first,
// then calls this endpoint with the resulting fileUrl.
router.post('/save/:id', authenticate, async (req, res, next) => {
  try {
    const { fileUrl, durationSeconds } = req.body;
    const rec = await Recording.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { fileUrl, durationSeconds, status: 'ready', stoppedAt: new Date() },
      { new: true }
    );
    if (!rec) throw new ApiError(404, 'Recording not found');
    res.json({ success: true, data: rec });
  } catch (err) {
    next(err);
  }
});

// GET /api/record/list
router.get('/list', authenticate, async (req, res, next) => {
  try {
    const { topic } = req.query;
    const filter = { user: req.user._id };
    if (topic) filter.topic = topic;
    const recs = await Recording.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: recs });
  } catch (err) {
    next(err);
  }
});

// GET /api/record/:id
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const rec = await Recording.findOne({ _id: req.params.id, user: req.user._id });
    if (!rec) throw new ApiError(404, 'Recording not found');
    res.json({ success: true, data: rec });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
