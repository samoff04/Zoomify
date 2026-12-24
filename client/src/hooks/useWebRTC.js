import { useEffect, useRef, useCallback } from 'react';
import { useMeetingStore } from '../store/meetingStore.js';

const buildIceServers = () => {
  const servers = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];
  const turnUrl = import.meta.env.VITE_TURN_URL;
  if (turnUrl) {
    servers.push({
      urls: turnUrl.split(',').map((u) => u.trim()),
      username: import.meta.env.VITE_TURN_USERNAME,
      credential: import.meta.env.VITE_TURN_CREDENTIAL,
    });
  }
  return { iceServers: servers };
};

const DISCONNECT_GRACE_MS = 8000;

const TIERS = [
  { scale: 1, bitrate: 2500000 },
  { scale: 1.5, bitrate: 1200000 },
  { scale: 2, bitrate: 600000 },
  { scale: 3, bitrate: 250000 },
];
const MANUAL_BITRATE = { 360: 700000, 720: 1500000, 1080: 3000000 };

const applyEncoding = (pc, levelId, tier) => {
  pc.getTransceivers()
    .map((t) => t.sender)
    .filter((sender) => sender.track?.kind === 'video')
    .forEach((sender) => {
      const params = sender.getParameters();
      if (!params.encodings || !params.encodings.length) params.encodings = [{}];
      const enc = params.encodings[0];
      if (levelId === 'auto') {
        enc.maxBitrate = TIERS[tier].bitrate;
        enc.scaleResolutionDownBy = TIERS[tier].scale;
      } else {
        enc.maxBitrate = MANUAL_BITRATE[levelId];
        enc.scaleResolutionDownBy = 1;
      }
      sender.setParameters(params).catch(() => {});
    });
};

export const useWebRTC = (socket, localStream, roomId) => {
  const peerConnectionsRef = useRef({});
  const pendingCandidatesRef = useRef({});
  const localStreamRef = useRef(localStream);
  const outgoingVideoRef = useRef(undefined);
  const qualityRef = useRef('auto');
  const tierRef = useRef({});

  useEffect(() => {
    localStreamRef.current = localStream;
  }, [localStream]);

  useEffect(() => {
    if (!socket || !roomId) return undefined;

    const connections = peerConnectionsRef.current;
    const pending = pendingCandidatesRef.current;
    const timers = {};
    const store = () => useMeetingStore.getState();
    const calm = {};

    const monitor = setInterval(async () => {
      let worst = 'good';
      for (const [id, pc] of Object.entries(connections)) {
        if (pc.connectionState !== 'connected') continue;
        let loss = 0;
        let rtt = 0;
        try {
          const stats = await pc.getStats();
          stats.forEach((r) => {
            if (r.type === 'remote-inbound-rtp' && r.kind === 'video') {
              loss = Math.max(loss, r.fractionLost || 0);
              rtt = Math.max(rtt, r.roundTripTime || 0);
            }
          });
        } catch {
          continue;
        }
        const level = loss > 0.1 || rtt > 0.6 ? 'poor' : loss > 0.03 || rtt > 0.3 ? 'fair' : 'good';
        if (level === 'poor') worst = 'poor';
        else if (level === 'fair' && worst === 'good') worst = 'fair';
        if (qualityRef.current !== 'auto') continue;
        let tier = tierRef.current[id] ?? 0;
        if (level === 'poor' && tier < TIERS.length - 1) {
          tier += 1;
          calm[id] = 0;
        } else if (level === 'good') {
          calm[id] = (calm[id] || 0) + 1;
          if (calm[id] >= 3 && tier > 0) {
            tier -= 1;
            calm[id] = 0;
          }
        } else {
          calm[id] = 0;
        }
        if (tier !== tierRef.current[id]) {
          tierRef.current[id] = tier;
          applyEncoding(pc, 'auto', tier);
        }
      }
      if (store().network !== worst) store().setNetwork(worst);
    }, 3000);

    const closePeer = (id) => {
      const pc = connections[id];
      if (pc) {
        pc.onconnectionstatechange = null;
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.close();
        delete connections[id];
      }
      delete pending[id];
      delete tierRef.current[id];
      clearTimeout(timers[id]);
      delete timers[id];
      store().removePeer(id);
    };

    const flushCandidates = async (id, pc) => {
      const queue = pending[id] || [];
      pending[id] = [];
      for (const candidate of queue) {
        try { await pc.addIceCandidate(candidate); } catch { /* stale candidate */ }
      }
    };

    const createPeerConnection = (id, name, initiator, info = {}) => {
      if (connections[id]) return connections[id];

      const pc = new RTCPeerConnection(buildIceServers());
      const local = localStreamRef.current;

      const audioTrack = local?.getAudioTracks()[0] || null;
      const videoTrack =
        outgoingVideoRef.current !== undefined
          ? outgoingVideoRef.current
          : local?.getVideoTracks()[0] || null;

      [['audio', audioTrack], ['video', videoTrack]].forEach(([kind, track]) => {
        if (track) {
          pc.addTrack(track, local || new MediaStream([track]));
        } else {
          pc.addTransceiver(kind, { direction: 'sendrecv' });
        }
      });

      const remoteStream = new MediaStream();

      pc.ontrack = (event) => {
        if (!remoteStream.getTracks().includes(event.track)) {
          remoteStream.addTrack(event.track);
        }
        store().updatePeer(id, { stream: remoteStream });
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc:ice-candidate', { targetSocketId: id, candidate: event.candidate });
        }
      };

      pc.onconnectionstatechange = () => {
        const state = pc.connectionState;
        clearTimeout(timers[id]);
        if (state === 'connected') {
          if (tierRef.current[id] === undefined) {
            const n = Object.keys(connections).length;
            tierRef.current[id] = n >= 5 ? 2 : n >= 3 ? 1 : 0;
          }
          applyEncoding(pc, qualityRef.current, tierRef.current[id]);
        }
        if (state === 'failed' || state === 'closed') {
          closePeer(id);
        } else if (state === 'disconnected') {
          timers[id] = setTimeout(() => {
            if (connections[id] === pc && pc.connectionState !== 'connected') closePeer(id);
          }, DISCONNECT_GRACE_MS);
        }
      };

      connections[id] = pc;

      store().addPeer(id, {
        socketId: id,
        userName: name,
        stream: remoteStream,
        userId: info.userId || null,
        avatar: info.avatar || '',
        isHost: !!info.isHost,
        hand: !!info.hand,
        audio: info.audio !== false,
        video: info.video !== false,
        screen: !!info.screen,
      });

      if (initiator) {
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => {
            socket.emit('webrtc:offer', { targetSocketId: id, offer: pc.localDescription, roomId });
          })
          .catch(console.error);
      }

      return pc;
    };

    const onParticipants = (participants) => {
      participants.forEach((p) => createPeerConnection(p.socketId, p.userName, true, p));
    };

    const onPeerJoined = (p) => {
      createPeerConnection(p.socketId, p.userName, false, p);
    };

    const onOffer = async ({ fromSocketId, fromUserName, offer }) => {
      try {
        const pc = connections[fromSocketId] || createPeerConnection(fromSocketId, fromUserName, false);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await flushCandidates(fromSocketId, pc);
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc:answer', { targetSocketId: fromSocketId, answer: pc.localDescription });
      } catch (err) {
        console.error('Offer handling failed', err);
      }
    };

    const onAnswer = async ({ fromSocketId, answer }) => {
      const pc = connections[fromSocketId];
      if (!pc || pc.signalingState !== 'have-local-offer') return;
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        await flushCandidates(fromSocketId, pc);
      } catch (err) {
        console.error('Answer handling failed', err);
      }
    };

    const onIceCandidate = async ({ fromSocketId, candidate }) => {
      if (!candidate) return;
      const pc = connections[fromSocketId];
      if (!pc || !pc.remoteDescription) {
        (pending[fromSocketId] = pending[fromSocketId] || []).push(candidate);
        return;
      }
      try { await pc.addIceCandidate(candidate); } catch { /* stale candidate */ }
    };

    const onPeerLeft = ({ socketId }) => closePeer(socketId);

    const onDisconnect = () => {
      clearInterval(monitor);
      Object.keys(connections).forEach(closePeer);
    };

    socket.on('room:participants',    onParticipants);
    socket.on('peer:joined',          onPeerJoined);
    socket.on('webrtc:offer',         onOffer);
    socket.on('webrtc:answer',        onAnswer);
    socket.on('webrtc:ice-candidate', onIceCandidate);
    socket.on('peer:left',            onPeerLeft);
    socket.on('disconnect',           onDisconnect);

    return () => {
      socket.off('room:participants',    onParticipants);
      socket.off('peer:joined',          onPeerJoined);
      socket.off('webrtc:offer',         onOffer);
      socket.off('webrtc:answer',        onAnswer);
      socket.off('webrtc:ice-candidate', onIceCandidate);
      socket.off('peer:left',            onPeerLeft);
      socket.off('disconnect',           onDisconnect);
      Object.keys(connections).forEach(closePeer);
      outgoingVideoRef.current = undefined;
      store().clearPeers();
    };
  }, [socket, roomId]);

  const setVideoQuality = useCallback((levelId) => {
    qualityRef.current = levelId;
    Object.entries(peerConnectionsRef.current).forEach(([id, pc]) => {
      tierRef.current[id] = tierRef.current[id] ?? 0;
      applyEncoding(pc, levelId, tierRef.current[id]);
    });
  }, []);

  const replaceTrack = useCallback(async (kind, track) => {
    if (kind === 'video') outgoingVideoRef.current = track;
    await Promise.all(
      Object.values(peerConnectionsRef.current).map((pc) => {
        const transceiver = pc.getTransceivers().find((t) => t.receiver?.track?.kind === kind);
        return transceiver ? transceiver.sender.replaceTrack(track).catch(() => {}) : null;
      })
    );
  }, []);

  const replaceVideoTrack = useCallback((track) => replaceTrack('video', track), [replaceTrack]);

  return { peerConnectionsRef, replaceVideoTrack, replaceTrack, setVideoQuality };
};
