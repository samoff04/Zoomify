import { v4 as uuidv4 } from 'uuid';
import Meeting from '../models/meeting.model.js';
import User from '../models/user.model.js';

export const createMeeting = async (req, res, next) => {
  try {
    const { title, password, maxParticipants } = req.body;
    const roomId = uuidv4().substring(0, 8) + '-' + uuidv4().substring(0, 4);

    const meeting = await Meeting.create({
      roomId,
      title: title || 'Instant Meeting',
      host: req.user._id,
      password: password || '',
      maxParticipants: maxParticipants || 10,
      status: 'waiting',
    });

    await Meeting.populate(meeting, { path: 'host', select: 'name email avatar' });

    res.status(201).json({ success: true, meeting });
  } catch (err) {
    next(err);
  }
};

export const getMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId })
      .populate('host', 'name');

    if (!meeting) {
      return res.status(404).json({ success: false, message: 'Meeting not found' });
    }

    res.json({
      success: true,
      meeting: {
        roomId: meeting.roomId,
        title: meeting.title,
        status: meeting.status,
        startedAt: meeting.startedAt,
        duration: meeting.duration,
        host: meeting.host ? { _id: meeting.host._id, name: meeting.host.name } : null,
        participants: meeting.participants.map((p) => ({ name: p.name })),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getUserMeetings = async (req, res, next) => {
  try {
    const meetings = await Meeting.find({
      $or: [
        { host: req.user._id },
        { 'participants.user': req.user._id },
      ],
    })
      .populate('host', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ success: true, meetings });
  } catch (err) {
    next(err);
  }
};

export const endMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId });

    if (!meeting) {
      return res.status(404).json({ success: false, message: 'Meeting not found' });
    }

    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only host can end the meeting' });
    }

    if (meeting.status === 'ended') {
      return res.json({ success: true, message: 'Meeting already ended', meeting });
    }

    const duration = meeting.startedAt
      ? Math.max(1, Math.round((Date.now() - meeting.startedAt.getTime()) / 60000))
      : 0;

    meeting.status = 'ended';
    meeting.endedAt = new Date();
    meeting.duration = duration;
    await meeting.save();

    await User.findByIdAndUpdate(req.user._id, {
      $inc: { totalMeetings: 1, totalMinutes: duration },
    });

    res.json({ success: true, message: 'Meeting ended', meeting });
  } catch (err) {
    next(err);
  }
};

export const saveAiNotes = async (req, res, next) => {
  try {
    const notes = typeof req.body.notes === 'string' ? req.body.notes.slice(0, 10000) : '';
    const meeting = await Meeting.findOneAndUpdate(
      { roomId: req.params.roomId },
      { aiNotes: notes },
      { new: true }
    );
    res.json({ success: true, meeting });
  } catch (err) {
    next(err);
  }
};

export const saveChatMessage = async (req, res, next) => {
  try {
    const { sender, senderId, message } = req.body;
    const meeting = await Meeting.findOneAndUpdate(
      { roomId: req.params.roomId },
      {
        $push: {
          chatMessages: { sender, senderId, message, timestamp: new Date() },
        },
      },
      { new: true }
    );
    res.json({ success: true, meeting });
  } catch (err) {
    next(err);
  }
};