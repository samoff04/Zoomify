import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';
import Meeting from '../models/meeting.model.js';

const AVATAR_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_CHARS = 160000;

export const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, jobTitle, bio, avatar } = req.body;
    const user = await User.findById(req.user._id);

    if (typeof name === 'string') {
      const trimmed = name.trim();
      if (trimmed.length < 2 || trimmed.length > 50) {
        return res.status(400).json({ success: false, message: 'Name must be 2-50 characters' });
      }
      user.name = trimmed;
    }
    if (typeof jobTitle === 'string') user.jobTitle = jobTitle.trim().slice(0, 60);
    if (typeof bio === 'string') user.bio = bio.trim().slice(0, 200);

    if (avatar === null || avatar === '') {
      user.avatar = '';
    } else if (typeof avatar === 'string') {
      if (avatar.length > MAX_AVATAR_CHARS || !AVATAR_RE.test(avatar)) {
        return res.status(400).json({ success: false, message: 'Profile photo must be a JPEG, PNG or WebP under 120 KB' });
      }
      user.avatar = avatar;
    }

    await user.save({ validateBeforeSave: false });
    res.json({ success: true, message: 'Profile updated', user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
};

export const updatePreferences = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const { joinMuted, joinCameraOff, captions } = req.body;
    if (typeof joinMuted === 'boolean') user.preferences.joinMuted = joinMuted;
    if (typeof joinCameraOff === 'boolean') user.preferences.joinCameraOff = joinCameraOff;
    if (typeof captions === 'boolean') user.preferences.captions = captions;
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
    }
    const user = await User.findById(req.user._id).select('+password');
    if (user.passwordSet !== false && !(await user.comparePassword(currentPassword || ''))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }
    user.password = newPassword;
    user.passwordSet = true;
    user.tokenVersion = (user.tokenVersion || 0) + 1;
    await user.save();
    const token = jwt.sign({ id: user._id, v: user.tokenVersion }, process.env.JWT_SECRET, {
      expiresIn: req.body.remember === true ? process.env.JWT_EXPIRES_IN || '30d' : '12h',
    });
    res.json({ success: true, message: 'Password updated', token, user: user.toPublicJSON() });
  } catch (err) {
    next(err);
  }
};

export const deleteAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+password');
    const confirmed = user.passwordSet === false
      ? req.body.confirm === 'DELETE'
      : await user.comparePassword(req.body.password || '');
    if (!confirmed) {
      return res.status(400).json({
        success: false,
        message: user.passwordSet === false ? 'Type DELETE to confirm' : 'Password is incorrect',
      });
    }
    await Meeting.deleteMany({ host: user._id });
    await Meeting.updateMany(
      { 'participants.user': user._id },
      { $set: { 'participants.$[p].user': null } },
      { arrayFilters: [{ 'p.user': user._id }] }
    );
    await User.deleteOne({ _id: user._id });
    res.json({ success: true, message: 'Account deleted' });
  } catch (err) {
    next(err);
  }
};

export const getStats = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const meetings = await Meeting.find({
      $or: [
        { host: req.user._id },
        { 'participants.user': req.user._id },
      ],
    }).sort({ createdAt: -1 }).limit(5);

    res.json({
      success: true,
      stats: {
        totalMeetings: user.totalMeetings,
        totalMinutes: user.totalMinutes,
        recentMeetings: meetings,
      },
    });
  } catch (err) {
    next(err);
  }
};
