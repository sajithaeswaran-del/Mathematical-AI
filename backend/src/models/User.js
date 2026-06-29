const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const LEVELS = [
  'LKG', 'UKG', 'Primary', 'Middle School', 'High School',
  'Competitive Exams', 'Diploma', 'Undergraduate', 'Postgraduate',
  'Engineering', 'Research',
];

const userSchema = new mongoose.Schema(
  {
    studentId: {
      type: String,
      unique: true,
      default: () => `MATHAI-${uuidv4().split('-')[0].toUpperCase()}`,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    level: { type: String, enum: LEVELS, default: 'High School' },
    avatar: { type: String, default: '' },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    tier: { type: String, enum: ['free', 'premium'], default: 'free' },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String },
    passwordResetToken: { type: String },
    passwordResetExpires: { type: Date },
    // Parental consent flow for minors (COPPA/GDPR-aware)
    isMinor: { type: Boolean, default: false },
    parentalConsentGiven: { type: Boolean, default: false },
    parentEmail: { type: String },
    refreshTokens: [{ type: String }],
    preferences: {
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
      language: { type: String, default: 'en' },
    },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

userSchema.index({ email: 1 });

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.refreshTokens;
  delete obj.emailVerificationToken;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
module.exports.LEVELS = LEVELS;
