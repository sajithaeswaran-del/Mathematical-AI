const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat' },
    format: { type: String, enum: ['pdf', 'docx', 'txt'], required: true },
    fileUrl: { type: String, required: true },
    title: String,
  },
  { timestamps: true }
);

const formulaSchema = new mongoose.Schema(
  {
    message: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    latex: { type: String, required: true },
    name: String,
    derivationSteps: [String],
    termExplanations: [
      {
        symbol: String,
        explanation: String,
      },
    ],
    topic: String,
  },
  { timestamps: true }
);

const progressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    topicsMastered: [{ topic: String, accuracy: Number, lastPracticed: Date }],
    totalQuestionsSolved: { type: Number, default: 0 },
    totalTimeSpentMinutes: { type: Number, default: 0 },
    currentStreakDays: { type: Number, default: 0 },
    longestStreakDays: { type: Number, default: 0 },
    lastActiveDate: Date,
  },
  { timestamps: true }
);

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['system', 'reminder', 'achievement', 'news'], default: 'system' },
    title: String,
    body: String,
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = {
  Document: mongoose.model('Document', documentSchema),
  Formula: mongoose.model('Formula', formulaSchema),
  Progress: mongoose.model('Progress', progressSchema),
  Notification: mongoose.model('Notification', notificationSchema),
};
