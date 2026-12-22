import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import Meeting from '../models/meeting.model.js';
import User from '../models/user.model.js';

const rooms = new Map();
const endTimers = new Map();
const END_GRACE_MS = 30000;

const clean = (value, max = 50) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const getUserFromToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

const finishMeeting = async (roomId) => {
  endTimers.delete(roomId);
  if (rooms.has(roomId)) return;
  try {
    const meeting = await Meeting.findOne({ roomId });
    if (!meeting || meeting.status === 'ended') return;
    const endedAt = new Date();
    const duration = meeting.startedAt
      ? Math.max(1, Math.round((endedAt.getTime() - meeting.startedAt.getTime()) / 60000))
      : 0;
    meeting.status = 'ended';
    meeting.endedAt = endedAt;
    meeting.duration = duration;
    await meeting.save();
    await User.findByIdAndUpdate(meeting.host, {
      $inc: { totalMeetings: 1, totalMinutes: duration },
    });
  } catch (e) {
    console.error('DB error on meeting end:', e.message);
  }
};

const scheduleEnd = (roomId) => {
  clearTimeout(endTimers.get(roomId));
  endTimers.set(roomId, setTimeout(() => finishMeeting(roomId), END_GRACE_MS));
};

const leaveRoom = (socket) => {
  const roomId = socket.currentRoom;
  if (!roomId) return;
  socket.currentRoom = null;

  const room = rooms.get(roomId);
  if (room && room.delete(socket.id)) {
    socket.to(roomId).emit('peer:left', { socketId: socket.id, userName: socket.userName });
    if (room.size === 0) {
      rooms.delete(roomId);
      scheduleEnd(roomId);
    }
  }
  socket.leave(roomId);
};

export const initSocket = (io) => {
  io.use(async (socket, next) => {
    const guestName = clean(socket.handshake.auth?.name) || 'Guest';
    socket.userName = guestName;
    socket.userId = null;

    const token = socket.handshake.auth?.token;
    if (token) {
      const decoded = getUserFromToken(token);
      if (decoded?.id) {
        socket.userId = String(decoded.id);
        try {
          const user = await User.findById(decoded.id).select('name');
          if (user?.name) socket.userName = user.name;
        } catch {
          socket.userName = guestName;
        }
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    const inRoom = (roomId) => roomId && socket.currentRoom === roomId;

    socket.on('room:join', async ({ roomId, userName, audio, video } = {}) => {
      roomId = clean(roomId, 100);
      if (!roomId) return;

      if (socket.currentRoom && socket.currentRoom !== roomId) leaveRoom(socket);
      if (!socket.userId && clean(userName)) socket.userName = clean(userName);

      let meeting = null;
      try {
        meeting = await Meeting.findOne({ roomId });
      } catch (e) {
        console.error('DB error on join:', e.message);
        socket.emit('room:error', { message: 'Could not load the meeting. Try again.' });
        return;
      }

      if (!meeting) {
        socket.emit('room:error', { message: 'Meeting not found' });
        return;
      }
      if (meeting.status === 'ended') {
        socket.emit('room:error', { message: 'This meeting has ended' });
        return;
      }

      const existing = rooms.get(roomId);
      const alreadyInside = existing?.has(socket.id);
      if (!alreadyInside && existing && existing.size >= (meeting.maxParticipants || 10)) {
        socket.emit('room:error', { message: 'This meeting is full' });
        return;
      }

      clearTimeout(endTimers.get(roomId));
      endTimers.delete(roomId);

      socket.join(roomId);
      socket.currentRoom = roomId;

      if (!rooms.has(roomId)) rooms.set(roomId, new Map());
      const room = rooms.get(roomId);
      room.set(socket.id, {
        socketId: socket.id,
        userId: socket.userId,
        userName: socket.userName,
        audio: audio !== false,
        video: video !== false,
        screen: false,
      });

      socket.emit(
        'room:participants',
        Array.from(room.values()).filter((p) => p.socketId !== socket.id)
      );

      socket.to(roomId).emit('peer:joined', {
        socketId: socket.id,
        userId: socket.userId,
        userName: socket.userName,
        audio: audio !== false,
        video: video !== false,
        screen: false,
      });

      try {
        if (meeting.status === 'waiting') {
          meeting.status = 'active';
          meeting.startedAt = new Date();
        }
        const known = meeting.participants.some((p) =>
          socket.userId
            ? p.user?.toString() === socket.userId
            : p.isGuest && p.name === socket.userName
        );
        if (!known) {
          meeting.participants.push(
            socket.userId
              ? { user: socket.userId, name: socket.userName }
              : { name: socket.userName, isGuest: true }
          );
        }
        await meeting.save();
      } catch (e) {
        console.error('DB error on join:', e.message);
      }
    });

    socket.on('room:leave', () => leaveRoom(socket));

    socket.on('webrtc:offer', ({ targetSocketId, offer } = {}) => {
      if (!rooms.get(socket.currentRoom)?.has(targetSocketId)) return;
      io.to(targetSocketId).emit('webrtc:offer', {
        fromSocketId: socket.id,
        fromUserName: socket.userName,
        offer,
      });
    });

    socket.on('webrtc:answer', ({ targetSocketId, answer } = {}) => {
      if (!rooms.get(socket.currentRoom)?.has(targetSocketId)) return;
      io.to(targetSocketId).emit('webrtc:answer', {
        fromSocketId: socket.id,
        answer,
      });
    });

    socket.on('webrtc:ice-candidate', ({ targetSocketId, candidate } = {}) => {
      if (!rooms.get(socket.currentRoom)?.has(targetSocketId)) return;
      io.to(targetSocketId).emit('webrtc:ice-candidate', {
        fromSocketId: socket.id,
        candidate,
      });
    });

    socket.on('media:toggle', ({ roomId, audio, video } = {}) => {
      if (!inRoom(roomId)) return;
      const peer = rooms.get(roomId)?.get(socket.id);
      if (peer) {
        if (typeof audio === 'boolean') peer.audio = audio;
        if (typeof video === 'boolean') peer.video = video;
      }
      socket.to(roomId).emit('peer:media-toggle', { socketId: socket.id, audio, video });
    });

    socket.on('screen:toggle', ({ roomId, sharing } = {}) => {
      if (!inRoom(roomId)) return;
      const peer = rooms.get(roomId)?.get(socket.id);
      if (peer) peer.screen = !!sharing;
      socket.to(roomId).emit('peer:screen', { socketId: socket.id, sharing: !!sharing });
    });

    socket.on('chat:message', ({ roomId, message } = {}) => {
      if (!inRoom(roomId)) return;
      const text = clean(message, 500);
      if (!text) return;
      const payload = {
        id: randomUUID(),
        sender: socket.userName,
        senderId: socket.id,
        message: text,
        timestamp: new Date().toISOString(),
      };
      io.to(roomId).emit('chat:message', payload);
      Meeting.updateOne(
        { roomId },
        { $push: { chatMessages: { sender: payload.sender, senderId: payload.senderId, message: text, timestamp: new Date() } } }
      ).catch(() => {});
    });

    socket.on('reaction:send', ({ roomId, emoji } = {}) => {
      if (!inRoom(roomId) || typeof emoji !== 'string' || emoji.length > 8) return;
      io.to(roomId).emit('reaction:received', {
        socketId: socket.id,
        userName: socket.userName,
        emoji,
        id: randomUUID(),
      });
    });

    socket.on('notes:update', ({ roomId, notes } = {}) => {
      if (!inRoom(roomId) || typeof notes !== 'string') return;
      socket.to(roomId).emit('notes:updated', { notes: notes.slice(0, 10000), updatedBy: socket.userName });
    });

    socket.on('speaking:start', ({ roomId } = {}) => {
      if (!inRoom(roomId)) return;
      socket.to(roomId).emit('peer:speaking', { socketId: socket.id, speaking: true });
    });

    socket.on('speaking:stop', ({ roomId } = {}) => {
      if (!inRoom(roomId)) return;
      socket.to(roomId).emit('peer:speaking', { socketId: socket.id, speaking: false });
    });

    socket.on('focus:toggle', ({ roomId, enabled } = {}) => {
      if (!inRoom(roomId)) return;
      socket.to(roomId).emit('focus:changed', { socketId: socket.id, enabled: !!enabled });
    });

    socket.on('disconnecting', () => leaveRoom(socket));
  });
};
