const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['image', 'pdf', 'docx', 'audio', 'video', 'file'], required: true },
    url: { type: String, required: true },
    originalName: String,
    mimeType: String,
    sizeBytes: Number,
    // For images: OCR result (e.g., from Mathpix), if applicable
    ocrLatex: String,
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat', required: true, index: true },
    sender: { type: String, enum: ['user', 'ai'], required: true },
    content: { type: String, default: '' },
    attachments: [attachmentSchema],
    // Structured tutoring metadata (topic, difficulty, level detected)
    meta: {
      topic: String,
      difficulty: String,
      level: String,
      steps: [String], // step-by-step breakdown, for AI messages
    },
    formulaRefs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Formula' }],
    graphData: mongoose.Schema.Types.Mixed, // JSON spec for client-side chart rendering
    likes: { type: Number, default: 0 },
    comments: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        text: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    editedFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null },
  },
  { timestamps: true }
);

const chatSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: 'New conversation' },
    topic: { type: String, default: 'general' },
    level: { type: String, default: '' },
    isFavorite: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

chatSchema.index({ user: 1, createdAt: -1 });
chatSchema.index({ title: 'text', topic: 'text' });

module.exports = {
  Chat: mongoose.model('Chat', chatSchema),
  Message: mongoose.model('Message', messageSchema),
};
