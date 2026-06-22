import User from '../models/user.model.js';
import Meeting from '../models/meeting.model.js';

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
    const { name, avatar } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name, avatar },
      { new: true, runValidators: true }
    );
    res.json({ success: true, user: updated.toPublicJSON() });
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