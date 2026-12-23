import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import asyncHandler from 'express-async-handler';
import User from '../models/user.model.js';
import { sendMail } from '../utils/mailer.js';

const signToken = (user, remember = false) =>
  jwt.sign({ id: user._id, v: user.tokenVersion || 0 }, process.env.JWT_SECRET, {
    expiresIn: remember ? process.env.JWT_EXPIRES_IN || '30d' : '12h',
  });

const clientBase = () =>
  (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const emailCandidates = (email) => {
  const lower = String(email || '').toLowerCase().trim();
  const [local, domain] = lower.split('@');
  const set = new Set([lower]);
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    set.add(`${local.split('+')[0].replace(/\./g, '')}@gmail.com`);
  }
  return Array.from(set);
};

export const getAuthConfig = (req, res) => {
  res.json({ success: true, googleClientId: process.env.GOOGLE_CLIENT_ID || null });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, remember } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    res.status(400).json({ success: false, message: 'Email already registered' });
    return;
  }

  const user = await User.create({ name, email, password });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    token: signToken(user, !!remember),
    user: user.toPublicJSON(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    res.status(401).json({ success: false, message: 'Invalid email or password' });
    return;
  }

  user.isOnline = true;
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'Login successful',
    token: signToken(user, !!remember),
    user: user.toPublicJSON(),
  });
});

export const googleLogin = asyncHandler(async (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    res.status(503).json({ success: false, message: 'Google sign-in is not configured' });
    return;
  }

  const { credential, remember } = req.body;
  if (typeof credential !== 'string' || credential.length < 20) {
    res.status(400).json({ success: false, message: 'Missing Google credential' });
    return;
  }

  let info;
  try {
    const response = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!response.ok) throw new Error('rejected');
    info = await response.json();
  } catch {
    res.status(401).json({ success: false, message: 'Google sign-in could not be verified' });
    return;
  }

  const validIssuer = ['accounts.google.com', 'https://accounts.google.com'].includes(info.iss);
  if (info.aud !== clientId || !validIssuer || String(info.email_verified) !== 'true' || !info.email || !info.sub) {
    res.status(401).json({ success: false, message: 'Google sign-in could not be verified' });
    return;
  }

  let user = await User.findOne({ googleId: info.sub });
  if (!user) {
    user = await User.findOne({ email: { $in: emailCandidates(info.email) } });
    if (user) {
      user.googleId = info.sub;
    } else {
      user = new User({
        name: String(info.name || info.email.split('@')[0]).slice(0, 50),
        email: info.email.toLowerCase(),
        googleId: info.sub,
        passwordSet: false,
      });
    }
  }

  user.isOnline = true;
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'Login successful',
    token: signToken(user, !!remember),
    user: user.toPublicJSON(),
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const generic = {
    success: true,
    message: 'If an account exists for that email, a reset link is on its way.',
  };

  const user = await User.findOne({ email: req.body.email });
  if (!user) {
    res.json(generic);
    return;
  }

  const token = crypto.randomBytes(32).toString('hex');
  user.passwordResetToken = hashToken(token);
  user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const link = `${clientBase()}/reset-password/${token}`;
  try {
    await sendMail({
      to: user.email,
      subject: 'Reset your Zoomify password',
      text: `Hi ${user.name},\n\nUse this link to choose a new password. It expires in 30 minutes.\n\n${link}\n\nIf you did not ask for this, you can ignore this email.`,
      html: `<p>Hi ${user.name.replace(/[<>&]/g, '')},</p><p>Use the link below to choose a new password. It expires in 30 minutes.</p><p><a href="${link}">Reset your password</a></p><p>If you did not ask for this, you can ignore this email.</p>`,
    });
  } catch (err) {
    console.error('Could not send reset email:', err.message);
  }

  res.json(generic);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({
    passwordResetToken: hashToken(req.params.token),
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    res.status(400).json({ success: false, message: 'This reset link is invalid or has expired' });
    return;
  }

  user.password = req.body.password;
  user.passwordSet = true;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  res.json({ success: true, message: 'Password updated. You can sign in now.' });
});

export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { isOnline: false });
  res.json({ success: true, message: 'Logged out successfully' });
});

export const logoutOthers = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save({ validateBeforeSave: false });
  res.json({
    success: true,
    message: 'Signed out of all other devices',
    token: signToken(user, req.body.remember === true),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  res.json({ success: true, user: user.toPublicJSON() });
});
