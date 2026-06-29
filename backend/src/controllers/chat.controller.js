const { Chat, Message } = require('../models/Chat');
const { Formula, Progress } = require('../models/Misc');
const { ApiError } = require('../middleware/errorHandler');
const aiTutor = require('../services/aiTutor.service');
const ocrService = require('../services/ocr.service');

// POST /api/chat/send  { chatId?, text, imageBase64?, level? }
async function sendMessage(req, res, next) {
  try {
    const { chatId, text, imageBase64, level } = req.body;
    if (!text && !imageBase64) throw new ApiError(400, 'text or imageBase64 is required');

    let chat = chatId ? await Chat.findOne({ _id: chatId, user: req.user._id }) : null;
    if (!chat) {
      chat = await Chat.create({
        user: req.user._id,
        title: (text || 'Image problem').slice(0, 60),
        level: level || req.user.level,
      });
    }

    let userContent = text || '';
    const attachments = [];

    if (imageBase64) {
      const ocrLatex = await ocrService.imageToLatex(imageBase64);
      if (ocrLatex) userContent = `${userContent}\n\n[Problem from image, OCR'd as LaTeX]: ${ocrLatex}`.trim();
      attachments.push({ type: 'image', url: '(stored separately)', ocrLatex: ocrLatex || undefined });
    }

    const userMsg = await Message.create({
      chat: chat._id,
      sender: 'user',
      content: userContent,
      attachments,
    });

    // Pull recent history for context (last 20 messages)
    const history = await Message.find({ chat: chat._id }).sort({ createdAt: 1 }).limit(20);

    const rawResponse = await aiTutor.getTutorResponse({
      level: chat.level || req.user.level,
      conversationHistory: history.slice(0, -1), // exclude the message just inserted
      userMessage: userContent,
    });

    const { cleanText, graphData, formulaData } = aiTutor.extractStructuredBlocks(rawResponse);

    let formulaDoc = null;
    if (formulaData?.latex) {
      formulaDoc = await Formula.create({
        message: null,
        user: req.user._id,
        latex: formulaData.latex,
        name: formulaData.name,
        derivationSteps: formulaData.derivationSteps || [],
        termExplanations: (formulaData.terms || []).map((t) => ({ symbol: t.symbol, explanation: t.explanation })),
        topic: chat.topic,
      });
    }

    const aiMsg = await Message.create({
      chat: chat._id,
      sender: 'ai',
      content: cleanText,
      graphData: graphData || undefined,
      formulaRefs: formulaDoc ? [formulaDoc._id] : [],
    });

    if (formulaDoc) {
      formulaDoc.message = aiMsg._id;
      await formulaDoc.save();
    }

    // Update lightweight progress stats
    await Progress.findOneAndUpdate(
      { user: req.user._id },
      { $inc: { totalQuestionsSolved: 1 }, $set: { lastActiveDate: new Date() } },
      { upsert: true }
    );

    res.json({
      success: true,
      data: {
        chatId: chat._id,
        userMessage: userMsg,
        aiMessage: aiMsg,
        formula: formulaDoc,
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/chat/history
async function getHistory(req, res, next) {
  try {
    const { q, topic, favorite } = req.query;
    const filter = { user: req.user._id, isArchived: false };
    if (favorite === 'true') filter.isFavorite = true;
    if (topic) filter.topic = topic;
    if (q) filter.$text = { $search: q };

    const chats = await Chat.find(filter).sort({ updatedAt: -1 }).limit(100);
    res.json({ success: true, data: chats });
  } catch (err) {
    next(err);
  }
}

// GET /api/chat/:id
async function getChat(req, res, next) {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, user: req.user._id });
    if (!chat) throw new ApiError(404, 'Chat not found');
    const messages = await Message.find({ chat: chat._id }).sort({ createdAt: 1 });
    res.json({ success: true, data: { chat, messages } });
  } catch (err) {
    next(err);
  }
}

// POST /api/chat/edit  { messageId, newText }
async function editMessage(req, res, next) {
  try {
    const { messageId, newText } = req.body;
    const original = await Message.findById(messageId);
    if (!original) throw new ApiError(404, 'Message not found');

    const chat = await Chat.findOne({ _id: original.chat, user: req.user._id });
    if (!chat) throw new ApiError(403, 'Not authorized');

    const editedMsg = await Message.create({
      chat: chat._id,
      sender: 'user',
      content: newText,
      editedFrom: original._id,
    });

    const history = await Message.find({ chat: chat._id }).sort({ createdAt: 1 });
    const rawResponse = await aiTutor.getTutorResponse({
      level: chat.level,
      conversationHistory: history.slice(0, -1),
      userMessage: newText,
    });
    const { cleanText, graphData } = aiTutor.extractStructuredBlocks(rawResponse);

    const aiMsg = await Message.create({ chat: chat._id, sender: 'ai', content: cleanText, graphData });

    res.json({ success: true, data: { userMessage: editedMsg, aiMessage: aiMsg } });
  } catch (err) {
    next(err);
  }
}

// POST /api/chat/:id/like  (toggle-style like on a message)
async function likeMessage(req, res, next) {
  try {
    const msg = await Message.findByIdAndUpdate(req.params.id, { $inc: { likes: 1 } }, { new: true });
    if (!msg) throw new ApiError(404, 'Message not found');
    res.json({ success: true, data: msg });
  } catch (err) {
    next(err);
  }
}

// POST /api/chat/:id/comment
async function commentOnMessage(req, res, next) {
  try {
    const { text } = req.body;
    const msg = await Message.findById(req.params.id);
    if (!msg) throw new ApiError(404, 'Message not found');
    msg.comments.push({ user: req.user._id, text });
    await msg.save();
    res.json({ success: true, data: msg });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/chat/:id
async function deleteChat(req, res, next) {
  try {
    const chat = await Chat.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!chat) throw new ApiError(404, 'Chat not found');
    await Message.deleteMany({ chat: chat._id });
    res.json({ success: true, message: 'Chat deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  sendMessage,
  getHistory,
  getChat,
  editMessage,
  likeMessage,
  commentOnMessage,
  deleteChat,
};
