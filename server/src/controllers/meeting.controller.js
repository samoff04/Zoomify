import { v4 as uuidv4 } from 'uuid';
import Meeting from '../models/meeting.model.js';
import User from '../models/user.model.js';

export const createMeeting = async (req, res, next) => {
  try {
    const { title, password, maxParticipants, scheduledFor, description } = req.body;
    let scheduled;
    if (scheduledFor) {
      scheduled = new Date(scheduledFor);
      if (Number.isNaN(scheduled.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid date' });
      }
    }
    const roomId = uuidv4().substring(0, 8) + '-' + uuidv4().substring(0, 4);

    const meeting = await Meeting.create({
      roomId,
      title: title || 'Instant Meeting',
      host: req.user._id,
      password: password || '',
      description: typeof description === 'string' ? description.slice(0, 300) : '',
      scheduledFor: scheduled,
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
        scheduledFor: meeting.scheduledFor,
        description: meeting.description,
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
    const meeting = await Meeting.findOne({ roomId: req.params.roomId });
    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });
    if (!isMember(meeting, req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not part of this meeting' });
    }
    meeting.aiNotes = notes;
    await meeting.save();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

function isMember(meeting, userId) {
  return (
    meeting.host.toString() === userId.toString() ||
    meeting.participants.some((p) => p.user && p.user.toString() === userId.toString())
  );
}

export const saveActionItems = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId });
    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });
    if (!isMember(meeting, req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not part of this meeting' });
    }
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const existing = new Set(meeting.actionItems.map((i) => i.text.toLowerCase()));
    items
      .filter((t) => typeof t === 'string')
      .map((t) => t.trim().slice(0, 240))
      .filter((t) => t && !existing.has(t.toLowerCase()))
      .slice(0, 20)
      .forEach((text) => {
        existing.add(text.toLowerCase());
        meeting.actionItems.push({ text });
      });
    await meeting.save();
    res.json({ success: true, actionItems: meeting.actionItems });
  } catch (err) {
    next(err);
  }
};

export const toggleActionItem = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId });
    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });
    if (!isMember(meeting, req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not part of this meeting' });
    }
    const item = meeting.actionItems.id(req.params.itemId);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    item.done = typeof req.body.done === 'boolean' ? req.body.done : !item.done;
    await meeting.save();
    res.json({ success: true, item });
  } catch (err) {
    next(err);
  }
};

export const getOpenActionItems = async (req, res, next) => {
  try {
    const meetings = await Meeting.find({
      $or: [{ host: req.user._id }, { 'participants.user': req.user._id }],
      'actionItems.0': { $exists: true },
    })
      .select('roomId title createdAt actionItems')
      .sort({ createdAt: -1 })
      .limit(30);

    const items = [];
    meetings.forEach((m) => {
      m.actionItems.forEach((i) => {
        items.push({
          _id: i._id,
          text: i.text,
          done: i.done,
          roomId: m.roomId,
          meetingTitle: m.title,
          createdAt: m.createdAt,
        });
      });
    });
    res.json({ success: true, items });
  } catch (err) {
    next(err);
  }
};

export const getMeetingDetails = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId }).populate('host', 'name');
    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });
    if (!isMember(meeting, req.user._id)) {
      return res.status(403).json({ success: false, message: 'Not part of this meeting' });
    }
    res.json({ success: true, meeting });
  } catch (err) {
    next(err);
  }
};

export const getCalendarMeetings = async (req, res, next) => {
  try {
    const from = new Date(req.query.from);
    const to = new Date(req.query.to);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || to <= from) {
      return res.status(400).json({ success: false, message: 'Invalid date range' });
    }
    if (to.getTime() - from.getTime() > 62 * 86400000) {
      return res.status(400).json({ success: false, message: 'Date range too large' });
    }

    const mine = { $or: [{ host: req.user._id }, { 'participants.user': req.user._id }] };
    const inRange = {
      $or: [
        { scheduledFor: { $gte: from, $lt: to } },
        { scheduledFor: null, createdAt: { $gte: from, $lt: to } },
        { scheduledFor: { $exists: false }, createdAt: { $gte: from, $lt: to } },
      ],
    };

    const meetings = await Meeting.find({ $and: [mine, inRange] })
      .select('roomId title status description scheduledFor createdAt duration host participants')
      .populate('host', 'name avatar')
      .sort({ scheduledFor: 1, createdAt: 1 })
      .limit(300)
      .lean();

    res.json({ success: true, meetings });
  } catch (err) {
    next(err);
  }
};

export const updateMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId });
    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });
    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the host can edit this meeting' });
    }
    if (meeting.status !== 'waiting') {
      return res.status(400).json({ success: false, message: 'Only meetings that have not started can be edited' });
    }

    const { title, description, scheduledFor } = req.body;
    if (typeof title === 'string') meeting.title = title.trim().slice(0, 100) || meeting.title;
    if (typeof description === 'string') meeting.description = description.slice(0, 300);
    if (scheduledFor !== undefined) {
      const when = new Date(scheduledFor);
      if (Number.isNaN(when.getTime())) {
        return res.status(400).json({ success: false, message: 'Invalid date' });
      }
      if (when.getTime() < Date.now() - 60000) {
        return res.status(400).json({ success: false, message: 'Choose a time in the future' });
      }
      meeting.scheduledFor = when;
    }

    await meeting.save();
    await Meeting.populate(meeting, { path: 'host', select: 'name email avatar' });
    res.json({ success: true, meeting });
  } catch (err) {
    next(err);
  }
};

export const deleteMeeting = async (req, res, next) => {
  try {
    const meeting = await Meeting.findOne({ roomId: req.params.roomId });
    if (!meeting) return res.status(404).json({ success: false, message: 'Meeting not found' });
    if (meeting.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the host can cancel this meeting' });
    }
    if (meeting.status !== 'waiting') {
      return res.status(400).json({ success: false, message: 'Only meetings that have not started can be cancelled' });
    }
    await meeting.deleteOne();
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};
