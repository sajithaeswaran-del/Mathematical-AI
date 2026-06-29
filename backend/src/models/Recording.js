const mongoose = require('mongoose');

const recordingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    chat: { type: mongoose.Schema.Types.ObjectId, ref: 'Chat' },
    title: { type: String, default: 'Recording' },
    topic: String,
    status: { type: String, enum: ['recording', 'processing', 'ready', 'failed'], default: 'recording' },
    fileUrl: String,
    durationSeconds: Number,
    startedAt: { type: Date, default: Date.now },
    stoppedAt: Date,
  },
  { timestamps: true }
);

recordingSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Recording', recordingSchema);
