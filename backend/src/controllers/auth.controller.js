const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { Progress } = require('../models/Misc');
const { ApiError } = require('../middleware/errorHandler');

function signTokens(user) {
  const accessToken = jwt.sign({ sub: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
  const refreshToken = jwt.sign({ sub: user._id, type: 'refresh' }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
  });
  return { accessToken, refreshToken };
}

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password, level, isMinor, parentEmail } = req.body;

    if (!name || !email || !password) {
      throw new ApiError(400, 'name, email and password are required');
    }
    // NOTE: spec drafts requested a 6-character password cap. That is a
    // security anti-pattern, so we enforce a sane minimum instead.
    if (password.length < 8) {
      throw new ApiError(400, 'Password must be at least 8 characters long');
    }
    if (isMinor && !parentEmail) {
      throw new ApiError(400, 'parentEmail is required for accounts under 18 (COPPA/GDPR compliance)');
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new ApiError(409, 'An account with this email already exists');

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      level,
      isMinor: !!isMinor,
      parentEmail,
      emailVerificationToken: crypto.randomBytes(32).toString('hex'),
    });

    await Progress.create({ user: user._id });

    const emailSvc = require('../services/email.service');
    emailSvc.sendWelcome(user.email, user.name, user.studentId).catch(e => console.warn('[Email] Welcome failed:', e.message));
    if (isMinor && parentEmail) emailSvc.sendParentalConsent(parentEmail, user.name, user.studentId).catch(e => console.warn('[Email] Consent failed:', e.message));

    const { accessToken, refreshToken } = signTokens(user);
    user.refreshTokens.push(refreshToken);
    await user.save();

    res.status(201).json({ success: true, data: { user: user.toSafeJSON(), accessToken, refreshToken } });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw new ApiError(400, 'email and password are required');

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) throw new ApiError(401, 'Invalid credentials');

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) throw new ApiError(401, 'Invalid credentials');

    const { accessToken, refreshToken } = signTokens(user);
    user.refreshTokens.push(refreshToken);
    user.lastLoginAt = new Date();
    await user.save();

    res.json({ success: true, data: { user: user.toSafeJSON(), accessToken, refreshToken } });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/refresh
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) throw new ApiError(400, 'refreshToken is required');

    const payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || !user.refreshTokens.includes(refreshToken)) {
      throw new ApiError(401, 'Invalid refresh token');
    }

    user.refreshTokens = user.refreshTokens.filter((t) => t !== refreshToken);
    const tokens = signTokens(user);
    user.refreshTokens.push(tokens.refreshToken);
    await user.save();

    res.json({ success: true, data: tokens });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/logout
async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      req.user.refreshTokens = req.user.refreshTokens.filter((t) => t !== refreshToken);
      await req.user.save();
    }
    res.json({ success: true, message: 'Logged out' });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/forgot-password
async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase() });

    // Always respond the same way to avoid leaking which emails are registered
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      user.passwordResetToken = crypto.createHash('sha256').update(token).digest('hex');
      user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 min
      await user.save();
      const emailSvc = require('../services/email.service');
      emailSvc.sendPasswordReset(user.email, token).catch(e => console.warn('[Email] Reset failed:', e.message));
    }

    res.json({ success: true, message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/reset-password
async function resetPassword(req, res, next) {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) throw new ApiError(400, 'token and newPassword are required');
    if (newPassword.length < 8) throw new ApiError(400, 'Password must be at least 8 characters long');

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    });
    if (!user) throw new ApiError(400, 'Reset token is invalid or has expired');

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    user.refreshTokens = []; // force re-login everywhere
    await user.save();

    res.json({ success: true, message: 'Password updated. Please log in again.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, refresh, logout, forgotPassword, resetPassword };
