const express = require('express');
const path = require('path');
const { authenticate } = require('../middleware/auth');
const { Chat, Message } = require('../models/Chat');
const { Document } = require('../models/Misc');
const docService = require('../services/document.service');
const { ApiError } = require('../middleware/errorHandler');

const router = express.Router();

// POST /api/export/generate  { chatId, format: 'pdf'|'docx' }
router.post('/generate', authenticate, async (req, res, next) => {
  try {
    const { chatId, format = 'pdf' } = req.body;
    const chat = await Chat.findOne({ _id: chatId, user: req.user._id });
    if (!chat) throw new ApiError(404, 'Chat not found');

    const messages = await Message.find({ chat: chat._id }).sort({ createdAt: 1 });

    let result;
    if (format === 'docx') {
      result = await docService.generateDocx({ chat, messages });
    } else if (format === 'pdf') {
      result = await docService.generatePdf({ chat, messages });
    } else {
      throw new ApiError(400, 'format must be pdf or docx');
    }

    const doc = await Document.create({
      user: req.user._id,
      chat: chat._id,
      format,
      fileUrl: `/api/export/download/${result.fileName}`,
      title: chat.title,
    });

    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

// GET /api/export/download/:fileName
router.get('/download/:fileName', authenticate, (req, res) => {
  const filePath = path.join(docService.OUTPUT_DIR, req.params.fileName);
  res.download(filePath);
});

// GET /api/export/list
router.get('/list', authenticate, async (req, res, next) => {
  try {
    const docs = await Document.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: docs });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
