const express = require('express');
const { authenticate } = require('../middleware/auth');
const ctrl = require('../controllers/chat.controller');
const aiTutor = require('../services/aiTutor.service');
const { Chat, Message } = require('../models/Chat');

const router = express.Router();

router.post('/message', authenticate, ctrl.sendMessage); // matches spec's /chat/message
router.post('/send', authenticate, ctrl.sendMessage); // alias matching alt spec naming
router.get('/history', authenticate, ctrl.getHistory);
router.get('/:id', authenticate, ctrl.getChat);
router.post('/edit', authenticate, ctrl.editMessage);
router.post('/message/:id/like', authenticate, ctrl.likeMessage);
router.post('/message/:id/comment', authenticate, ctrl.commentOnMessage);
router.delete('/:id', authenticate, ctrl.deleteChat);

// GET /api/chat/:id/stream?text=... — Server-Sent Events streaming response
router.get('/:id/stream', authenticate, async (req, res, next) => {
  try {
    const { text } = req.query;
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
    if (!chat) return res.status(404).end();

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const history = await Message.find({ chat: chat._id }).sort({ createdAt: 1 }).limit(20);
    await Message.create({ chat: chat._id, sender: 'user', content: text });

    let fullText = '';
    await aiTutor.streamTutorResponse({
      level: chat.level,
      conversationHistory: history,
      userMessage: text,
      onToken: (token) => {
        fullText += token;
        res.write(`data: ${JSON.stringify({ token })}\n\n`);
      },
    });

    const { cleanText, graphData } = aiTutor.extractStructuredBlocks(fullText);
    await Message.create({ chat: chat._id, sender: 'ai', content: cleanText, graphData });

    res.write(`event: done\ndata: {}\n\n`);
    res.end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
