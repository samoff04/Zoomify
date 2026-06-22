import jwt from 'jsonwebtoken';
import Meeting from '../models/meeting.model.js';

const rooms = new Map();

const getUserFromToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

export const initSocket = (io) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (token) {
      const user = getUserFromToken(token);
      if (user) {
        socket.userId = user.id;
        socket.userName = socket.handshake.auth.name || 'Guest';
      }
    }
    socket.userName = socket.handshake.auth.name || socket.userName || 'Guest';
    next();
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} | User: ${socket.userName}`);

    socket.on('room:join', async ({ roomId, userName, userId }) => {
      socket.join(roomId);
      socket.currentRoom = roomId;
      socket.userName = userName || socket.userName;
      socket.userId = userId || socket.userId;

      if (!rooms.has(roomId)) rooms.set(roomId, new Map());
      rooms.get(roomId).set(socket.id, {
        socketId: socket.id,
        userId: socket.userId,
        userName: socket.userName,
        audio: true,
        video: true,
      });

      const participants = Array.from(rooms.get(roomId).values());

      socket.emit('room:participants', participants.filter((p) => p.socketId !== socket.id));

      socket.to(roomId).emit('peer:joined', {
        socketId: socket.id,
        userId: socket.userId,
        userName: socket.userName,
      });

      try {
        const meeting = await Meeting.findOne({ roomId });
        if (meeting && meeting.status === 'waiting') {
          meeting.status = 'active';
          meeting.startedAt = new Date();
          await meeting.save();
        }
        if (meeting && socket.userId) {
          const alreadyIn = meeting.participants.some(
            (p) => p.user?.toString() === socket.userId
          );
          if (!alreadyIn) {
            meeting.participants.push({ user: socket.userId, name: socket.userName });
            await meeting.save();
          }
        }
      } catch (e) {
        console.error('DB error on join:', e.message);
      }

      console.log(`👥 ${socket.userName} joined room ${roomId}`);
    });

    socket.on('webrtc:offer', ({ targetSocketId, offer, roomId }) => {
      io.to(targetSocketId).emit('webrtc:offer', {
        fromSocketId: socket.id,
        fromUserName: socket.userName,
        offer,
      });
    });

    socket.on('webrtc:answer', ({ targetSocketId, answer }) => {
      io.to(targetSocketId).emit('webrtc:answer', {
        fromSocketId: socket.id,
        answer,
      });
    });

    socket.on('webrtc:ice-candidate', ({ targetSocketId, candidate }) => {
      io.to(targetSocketId).emit('webrtc:ice-candidate', {
        fromSocketId: socket.id,
        candidate,
      });
    });

    socket.on('media:toggle', ({ roomId, audio, video }) => {
      if (rooms.has(roomId) && rooms.get(roomId).has(socket.id)) {
        const peer = rooms.get(roomId).get(socket.id);
        if (audio !== undefined) peer.audio = audio;
        if (video !== undefined) peer.video = video;
        rooms.get(roomId).set(socket.id, peer);
      }
      socket.to(roomId).emit('peer:media-toggle', {
        socketId: socket.id,
        audio,
        video,
      });
    });

    socket.on('chat:message', ({ roomId, message }) => {
      const payload = {
        id: Date.now().toString(),
        sender: socket.userName,
        senderId: socket.id,
        message,
        timestamp: new Date().toISOString(),
      };
      io.to(roomId).emit('chat:message', payload);
    });

    socket.on('reaction:send', ({ roomId, emoji }) => {
      io.to(roomId).emit('reaction:received', {
        socketId: socket.id,
        userName: socket.userName,
        emoji,
        id: Date.now().toString(),
      });
    });

    socket.on('notes:update', ({ roomId, notes }) => {
      socket.to(roomId).emit('notes:updated', { notes, updatedBy: socket.userName });
    });

    socket.on('speaking:start', ({ roomId }) => {
      socket.to(roomId).emit('peer:speaking', { socketId: socket.id, speaking: true });
    });

    socket.on('speaking:stop', ({ roomId }) => {
      socket.to(roomId).emit('peer:speaking', { socketId: socket.id, speaking: false });
    });

    socket.on('focus:toggle', ({ roomId, enabled }) => {
      io.to(roomId).emit('focus:changed', { socketId: socket.id, enabled });
    });

    socket.on('disconnecting', () => {
      const roomId = socket.currentRoom;
      if (roomId && rooms.has(roomId)) {
        rooms.get(roomId).delete(socket.id);
        if (rooms.get(roomId).size === 0) rooms.delete(roomId);
        socket.to(roomId).emit('peer:left', { socketId: socket.id, userName: socket.userName });
        console.log(`👋 ${socket.userName} left room ${roomId}`);
      }
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};