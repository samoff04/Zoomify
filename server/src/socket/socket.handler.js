import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import Meeting from '../models/meeting.model.js';
import User from '../models/user.model.js';

const rooms = new Map();
const roomMeta = new Map();
const endTimers = new Map();
const END_GRACE_MS = 30000;
const AIRTIME_TICK_MS = 3000;
const MAX_TRANSCRIPT = 3000;

const clean = (value, max = 50) =>
  typeof value === 'string' ? value.trim().slice(0, max) : '';

const getUserFromToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
};

const getMeta = (roomId) => {
  if (!roomMeta.has(roomId)) {
    roomMeta.set(roomId, {
      locked: false,
      waitingRoom: false,
      waiting: new Map(),
      admitted: new Set(),
      removed: new Set(),
      polls: [],
      transcript: [],
      airtime: new Map(),
      lastAirtime: '',
      timer: null,
      hostUserId: null,
    });
  }
  return roomMeta.get(roomId);
};

const userKey = (socket) => socket.userId || `guest:${socket.userName}`;

const publicPoll = (poll) => ({
  id: poll.id,
  question: poll.question,
  open: poll.open,
  options: poll.options.map((o) => ({ text: o.text, votes: o.votes })),
  total: poll.options.reduce((sum, o) => sum + o.votes, 0),
});

const roomState = (meta) => ({
  locked: meta.locked,
  waitingRoom: meta.waitingRoom,
  polls: meta.polls.map(publicPoll),
});

const addTalkTime = (meta, participant, name, key) => {
  if (!participant?.speakingSince) return;
  const ms = Date.now() - participant.speakingSince;
  participant.speakingSince = null;
  const entry = meta.airtime.get(key) || { name, ms: 0 };
  entry.ms += ms;
  meta.airtime.set(key, entry);
};

const airtimeSnapshot = (roomId) => {
  const meta = roomMeta.get(roomId);
  if (!meta) return [];
  const now = Date.now();
  const merged = new Map();
  meta.airtime.forEach((v, k) => merged.set(k, { key: k, name: v.name, ms: v.ms }));
  rooms.get(roomId)?.forEach((p) => {
    if (!p.speakingSince) return;
    const k = p.userId || `guest:${p.userName}`;
    const cur = merged.get(k) || { key: k, name: p.userName, ms: 0 };
    cur.ms += now - p.speakingSince;
    merged.set(k, cur);
  });
  return Array.from(merged.values());
};

const finishMeeting = async (roomId) => {
  endTimers.delete(roomId);
  if (rooms.has(roomId)) return;
  const meta = roomMeta.get(roomId);
  try {
    const meeting = await Meeting.findOne({ roomId });
    if (meeting && meeting.status !== 'ended') {
      const endedAt = new Date();
      const duration = meeting.startedAt
        ? Math.max(1, Math.round((endedAt.getTime() - meeting.startedAt.getTime()) / 60000))
        : 0;
      meeting.status = 'ended';
      meeting.endedAt = endedAt;
      meeting.duration = duration;
      if (meta) {
        meeting.transcript = meta.transcript.slice(0, MAX_TRANSCRIPT);
        meeting.airtime = airtimeSnapshot(roomId).map((a) => ({
          name: a.name,
          seconds: Math.round(a.ms / 1000),
        }));
        meeting.polls = meta.polls.map((p) => ({
          question: p.question,
          options: p.options.map((o) => ({ text: o.text, votes: o.votes })),
        }));
      }
      await meeting.save();
      await User.findByIdAndUpdate(meeting.host, {
        $inc: { totalMeetings: 1, totalMinutes: duration },
      });
    }
  } catch (e) {
    console.error('DB error on meeting end:', e.message);
  }
  if (!rooms.has(roomId)) roomMeta.delete(roomId);
};

const scheduleEnd = (roomId) => {
  clearTimeout(endTimers.get(roomId));
  endTimers.set(roomId, setTimeout(() => finishMeeting(roomId), END_GRACE_MS));
};

export const initSocket = (io) => {
  const hostSockets = (roomId) => {
    const meta = roomMeta.get(roomId);
    const room = rooms.get(roomId);
    if (!meta || !room) return [];
    return Array.from(room.values()).filter((p) => p.isHost).map((p) => p.socketId);
  };

  const emitWaitingList = (roomId) => {
    const meta = roomMeta.get(roomId);
    if (!meta) return;
    const list = Array.from(meta.waiting.values()).map((w) => ({
      socketId: w.socketId,
      userName: w.userName,
      avatar: w.avatar,
    }));
    hostSockets(roomId).forEach((id) => io.to(id).emit('waiting:list', list));
  };

  const recordPresence = (socket, roomId) => {
    if (!socket.joinedRoomAt) return;
    const seconds = Math.max(0, Math.round((Date.now() - socket.joinedRoomAt) / 1000));
    socket.joinedRoomAt = null;
    const match = socket.userId
      ? { roomId, 'participants.user': socket.userId }
      : { roomId, participants: { $elemMatch: { isGuest: true, name: socket.userName } } };
    const field = 'participants.$';
    Meeting.updateOne(match, {
      $inc: { [`${field}.seconds`]: seconds },
      $set: { [`${field}.leftAt`]: new Date() },
    }).catch((e) => console.error('DB error on presence:', e.message));
  };

  const leaveRoom = (socket) => {
    const roomId = socket.currentRoom;
    if (!roomId) return;
    socket.currentRoom = null;

    const room = rooms.get(roomId);
    const meta = roomMeta.get(roomId);
    if (room && room.has(socket.id)) {
      if (meta) addTalkTime(meta, room.get(socket.id), socket.userName, userKey(socket));
      recordPresence(socket, roomId);
      room.delete(socket.id);
      socket.to(roomId).emit('peer:left', { socketId: socket.id, userName: socket.userName });
      if (room.size === 0) {
        rooms.delete(roomId);
        if (meta) {
          clearInterval(meta.timer);
          meta.timer = null;
        }
        scheduleEnd(roomId);
      }
    }
    socket.leave(roomId);
  };

  const dropWaiting = (socket) => {
    const roomId = socket.waitingFor;
    if (!roomId) return;
    socket.waitingFor = null;
    const meta = roomMeta.get(roomId);
    if (meta?.waiting.delete(socket.id)) emitWaitingList(roomId);
  };

  const enterRoom = async (socket, meeting, { roomId, audio, video }) => {
    const meta = getMeta(roomId);
    meta.hostUserId = String(meeting.host);
    const isHost = !!socket.userId && socket.userId === meta.hostUserId;

    clearTimeout(endTimers.get(roomId));
    endTimers.delete(roomId);

    socket.join(roomId);
    socket.currentRoom = roomId;

    if (!rooms.has(roomId)) rooms.set(roomId, new Map());
    const room = rooms.get(roomId);

    const me = {
      socketId: socket.id,
      userId: socket.userId,
      userName: socket.userName,
      avatar: socket.avatar || '',
      audio: audio !== false,
      video: video !== false,
      screen: false,
      hand: false,
      isHost,
      speakingSince: null,
    };
    room.set(socket.id, me);

    if (!meta.timer) {
      meta.timer = setInterval(() => {
        const snapshot = airtimeSnapshot(roomId);
        const hash = JSON.stringify(snapshot.map((a) => [a.key, Math.round(a.ms / 1000)]));
        if (hash === meta.lastAirtime) return;
        meta.lastAirtime = hash;
        io.to(roomId).emit('airtime:update', snapshot);
      }, AIRTIME_TICK_MS);
    }

    const strip = ({ speakingSince, ...rest }) => rest;

    socket.emit(
      'room:participants',
      Array.from(room.values()).filter((p) => p.socketId !== socket.id).map(strip)
    );
    socket.emit('room:state', { ...roomState(meta), isHost, selfSocketId: socket.id });
    socket.emit('airtime:update', airtimeSnapshot(roomId));
    socket.to(roomId).emit('peer:joined', strip(me));

    if (isHost) emitWaitingList(roomId);

    socket.joinedRoomAt = Date.now();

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
  };

  io.use(async (socket, next) => {
    const guestName = clean(socket.handshake.auth?.name) || 'Guest';
    socket.userName = guestName;
    socket.userId = null;
    socket.avatar = '';

    const token = socket.handshake.auth?.token;
    if (token) {
      const decoded = getUserFromToken(token);
      if (decoded?.id) {
        socket.userId = String(decoded.id);
        try {
          const user = await User.findById(decoded.id).select('name avatar tokenVersion');
          if (!user || (decoded.v ?? 0) !== (user.tokenVersion ?? 0)) {
            socket.userId = null;
          } else {
            socket.userName = user.name || guestName;
            socket.avatar = user.avatar || '';
          }
        } catch {
          socket.userName = guestName;
        }
      }
    }
    next();
  });

  io.on('connection', (socket) => {
    const inRoom = (roomId) => roomId && socket.currentRoom === roomId;
    const myEntry = () => rooms.get(socket.currentRoom)?.get(socket.id);
    const isHostHere = (roomId) => inRoom(roomId) && !!myEntry()?.isHost;

    socket.on('room:join', async ({ roomId, userName, audio, video } = {}) => {
      roomId = clean(roomId, 100);
      if (!roomId) return;

      if (socket.currentRoom && socket.currentRoom !== roomId) leaveRoom(socket);
      dropWaiting(socket);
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

      const meta = getMeta(roomId);
      const isHost = !!socket.userId && socket.userId === String(meeting.host);
      const existing = rooms.get(roomId);
      const alreadyInside = existing?.has(socket.id);

      if (!isHost && (meta.removed.has(userKey(socket)) || meta.removed.has(socket.id))) {
        socket.emit('room:error', { message: 'You were removed from this meeting' });
        return;
      }
      if (!isHost && meta.locked && !alreadyInside) {
        socket.emit('room:error', { message: 'This meeting is locked by the host' });
        return;
      }
      if (!alreadyInside && existing && existing.size >= (meeting.maxParticipants || 10)) {
        socket.emit('room:error', { message: 'This meeting is full' });
        return;
      }

      if (!isHost && meta.waitingRoom && !meta.admitted.has(userKey(socket)) && !alreadyInside) {
        meta.waiting.set(socket.id, {
          socketId: socket.id,
          userName: socket.userName,
          avatar: socket.avatar,
          key: userKey(socket),
          audio,
          video,
        });
        socket.waitingFor = roomId;
        socket.emit('room:waiting', { roomId });
        emitWaitingList(roomId);
        return;
      }

      await enterRoom(socket, meeting, { roomId, audio, video });
    });

    socket.on('waiting:admit', async ({ roomId, socketId, all } = {}) => {
      if (!isHostHere(roomId)) return;
      const meta = roomMeta.get(roomId);
      if (!meta) return;
      const targets = all ? Array.from(meta.waiting.keys()) : [socketId];
      for (const id of targets) {
        const entry = meta.waiting.get(id);
        const target = io.sockets.sockets.get(id);
        if (!entry || !target) {
          meta.waiting.delete(id);
          continue;
        }
        meta.waiting.delete(id);
        target.waitingFor = null;
        meta.admitted.add(entry.key);
        try {
          const meeting = await Meeting.findOne({ roomId });
          if (!meeting || meeting.status === 'ended') {
            target.emit('room:error', { message: 'This meeting has ended' });
            continue;
          }
          const room = rooms.get(roomId);
          if (room && room.size >= (meeting.maxParticipants || 10)) {
            target.emit('room:error', { message: 'This meeting is full' });
            continue;
          }
          await enterRoom(target, meeting, { roomId, audio: entry.audio, video: entry.video });
        } catch (e) {
          console.error('DB error on admit:', e.message);
        }
      }
      emitWaitingList(roomId);
    });

    socket.on('waiting:deny', ({ roomId, socketId } = {}) => {
      if (!isHostHere(roomId)) return;
      const meta = roomMeta.get(roomId);
      const target = io.sockets.sockets.get(socketId);
      if (!meta?.waiting.delete(socketId)) return;
      if (target) {
        target.waitingFor = null;
        target.emit('room:error', { message: 'The host declined your request to join' });
      }
      emitWaitingList(roomId);
    });

    socket.on('room:leave', () => {
      dropWaiting(socket);
      leaveRoom(socket);
    });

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
      io.to(targetSocketId).emit('webrtc:answer', { fromSocketId: socket.id, answer });
    });

    socket.on('webrtc:ice-candidate', ({ targetSocketId, candidate } = {}) => {
      if (!rooms.get(socket.currentRoom)?.has(targetSocketId)) return;
      io.to(targetSocketId).emit('webrtc:ice-candidate', { fromSocketId: socket.id, candidate });
    });

    socket.on('media:toggle', ({ roomId, audio, video } = {}) => {
      if (!inRoom(roomId)) return;
      const peer = myEntry();
      if (peer) {
        if (typeof audio === 'boolean') peer.audio = audio;
        if (typeof video === 'boolean') peer.video = video;
      }
      socket.to(roomId).emit('peer:media-toggle', { socketId: socket.id, audio, video });
    });

    socket.on('screen:toggle', ({ roomId, sharing } = {}) => {
      if (!inRoom(roomId)) return;
      const peer = myEntry();
      if (peer) peer.screen = !!sharing;
      socket.to(roomId).emit('peer:screen', { socketId: socket.id, sharing: !!sharing });
    });

    socket.on('hand:toggle', ({ roomId, raised } = {}) => {
      if (!inRoom(roomId)) return;
      const peer = myEntry();
      if (peer) peer.hand = !!raised;
      socket.to(roomId).emit('peer:hand', {
        socketId: socket.id,
        userName: socket.userName,
        raised: !!raised,
      });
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
      const peer = myEntry();
      if (peer && !peer.speakingSince) peer.speakingSince = Date.now();
      socket.to(roomId).emit('peer:speaking', { socketId: socket.id, speaking: true });
    });

    socket.on('speaking:stop', ({ roomId } = {}) => {
      if (!inRoom(roomId)) return;
      const meta = roomMeta.get(roomId);
      if (meta) addTalkTime(meta, myEntry(), socket.userName, userKey(socket));
      socket.to(roomId).emit('peer:speaking', { socketId: socket.id, speaking: false });
    });

    socket.on('focus:toggle', ({ roomId, enabled } = {}) => {
      if (!inRoom(roomId)) return;
      socket.to(roomId).emit('focus:changed', { socketId: socket.id, enabled: !!enabled });
    });

    socket.on('caption:send', ({ roomId, text, final } = {}) => {
      if (!inRoom(roomId)) return;
      const line = clean(text, 300);
      if (!line) return;
      const payload = {
        socketId: socket.id,
        userName: socket.userName,
        text: line,
        final: !!final,
        at: new Date().toISOString(),
      };
      socket.to(roomId).emit('caption:received', payload);
      if (payload.final) {
        const meta = roomMeta.get(roomId);
        if (meta && meta.transcript.length < MAX_TRANSCRIPT) {
          meta.transcript.push({ speaker: socket.userName, text: line, at: new Date(payload.at) });
        }
      }
    });

    socket.on('poll:create', ({ roomId, question, options } = {}) => {
      if (!isHostHere(roomId)) return;
      const meta = roomMeta.get(roomId);
      const q = clean(question, 200);
      const opts = Array.isArray(options)
        ? options.map((o) => clean(o, 80)).filter(Boolean).slice(0, 6)
        : [];
      if (!meta || !q || opts.length < 2 || meta.polls.length >= 20) return;
      const poll = {
        id: randomUUID(),
        question: q,
        open: true,
        options: opts.map((text) => ({ text, votes: 0 })),
        voters: new Set(),
      };
      meta.polls.push(poll);
      io.to(roomId).emit('poll:updated', publicPoll(poll));
    });

    socket.on('poll:vote', ({ roomId, pollId, optionIndex } = {}) => {
      if (!inRoom(roomId)) return;
      const poll = roomMeta.get(roomId)?.polls.find((p) => p.id === pollId);
      if (!poll || !poll.open) return;
      const key = userKey(socket);
      if (poll.voters.has(key) || !poll.options[optionIndex]) return;
      poll.voters.add(key);
      poll.options[optionIndex].votes += 1;
      io.to(roomId).emit('poll:updated', publicPoll(poll));
    });

    socket.on('poll:close', ({ roomId, pollId } = {}) => {
      if (!isHostHere(roomId)) return;
      const poll = roomMeta.get(roomId)?.polls.find((p) => p.id === pollId);
      if (!poll) return;
      poll.open = false;
      io.to(roomId).emit('poll:updated', publicPoll(poll));
    });

    socket.on('host:mute', ({ roomId, targetSocketId } = {}) => {
      if (!isHostHere(roomId) || !rooms.get(roomId)?.has(targetSocketId)) return;
      io.to(targetSocketId).emit('host:mute-request', { by: socket.userName });
    });

    socket.on('host:mute-all', ({ roomId } = {}) => {
      if (!isHostHere(roomId)) return;
      socket.to(roomId).emit('host:mute-request', { by: socket.userName });
    });

    socket.on('host:remove', ({ roomId, targetSocketId } = {}) => {
      if (!isHostHere(roomId) || targetSocketId === socket.id) return;
      const meta = roomMeta.get(roomId);
      const target = io.sockets.sockets.get(targetSocketId);
      const entry = rooms.get(roomId)?.get(targetSocketId);
      if (!meta || !target || !entry) return;
      meta.removed.add(userKey(target));
      meta.removed.add(target.id);
      target.emit('room:removed', { by: socket.userName });
      leaveRoom(target);
    });

    socket.on('host:lock', ({ roomId, locked } = {}) => {
      if (!isHostHere(roomId)) return;
      const meta = roomMeta.get(roomId);
      if (!meta) return;
      meta.locked = !!locked;
      io.to(roomId).emit('room:state', { ...roomState(meta) });
    });

    socket.on('host:waiting-room', ({ roomId, enabled } = {}) => {
      if (!isHostHere(roomId)) return;
      const meta = roomMeta.get(roomId);
      if (!meta) return;
      meta.waitingRoom = !!enabled;
      io.to(roomId).emit('room:state', { ...roomState(meta) });
    });

    socket.on('host:end', async ({ roomId } = {}) => {
      if (!isHostHere(roomId)) return;
      const meta = roomMeta.get(roomId);
      meta?.waiting.forEach((w) => {
        io.to(w.socketId).emit('room:error', { message: 'This meeting has ended' });
      });
      meta?.waiting.clear();
      io.to(roomId).emit('room:ended', { by: socket.userName });
      const members = Array.from(rooms.get(roomId)?.keys() || []);
      members.forEach((id) => {
        const s = io.sockets.sockets.get(id);
        if (s) leaveRoom(s);
      });
      clearTimeout(endTimers.get(roomId));
      await finishMeeting(roomId);
    });

    socket.on('disconnecting', () => {
      dropWaiting(socket);
      leaveRoom(socket);
    });
  });
};
