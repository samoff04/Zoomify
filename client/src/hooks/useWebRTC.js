import { useEffect, useRef, useCallback } from 'react';
import { useMeetingStore } from '../store/meetingStore.js';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

export const useWebRTC = (socket, localStream, roomId) => {
  const peerConnectionsRef = useRef({});
  const { addPeer, removePeer, updatePeer, clearPeers } = useMeetingStore();

  const createPeerConnection = useCallback(
    (targetSocketId, targetUserName, initiator) => {
      if (peerConnectionsRef.current[targetSocketId]) return;

      const pc = new RTCPeerConnection(ICE_SERVERS);

      if (localStream) {
        localStream.getTracks().forEach((track) => {
          pc.addTrack(track, localStream);
        });
      }

      const remoteStream = new MediaStream();
      pc.ontrack = (event) => {
        event.streams[0].getTracks().forEach((track) => {
          remoteStream.addTrack(track);
        });
        updatePeer(targetSocketId, { stream: remoteStream });
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('webrtc:ice-candidate', {
            targetSocketId,
            candidate: event.candidate,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) {
          removePeer(targetSocketId);
          delete peerConnectionsRef.current[targetSocketId];
        }
      };

      peerConnectionsRef.current[targetSocketId] = pc;

      addPeer(targetSocketId, {
        socketId: targetSocketId,
        userName: targetUserName,
        stream: remoteStream,
        audio: true,
        video: true,
      });

      if (initiator) {
        pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: true })
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => {
            socket.emit('webrtc:offer', {
              targetSocketId,
              offer: pc.localDescription,
              roomId,
            });
          })
          .catch(console.error);
      }

      return pc;
    },
    [socket, localStream, roomId, addPeer, removePeer, updatePeer]
  );

  useEffect(() => {
    if (!socket || !roomId) return;

    const onParticipants = (participants) => {
      participants.forEach(({ socketId, userName }) => {
        createPeerConnection(socketId, userName, true);
      });
    };

    const onPeerJoined = ({ socketId, userName }) => {
      createPeerConnection(socketId, userName, false);
    };

    const onOffer = async ({ fromSocketId, fromUserName, offer }) => {
      let pc = peerConnectionsRef.current[fromSocketId];
      if (!pc) {
        pc = createPeerConnection(fromSocketId, fromUserName, false);
      }
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc:answer', { targetSocketId: fromSocketId, answer: pc.localDescription });
    };

    const onAnswer = async ({ fromSocketId, answer }) => {
      const pc = peerConnectionsRef.current[fromSocketId];
      if (pc && pc.signalingState !== 'stable') {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    };

    const onIceCandidate = async ({ fromSocketId, candidate }) => {
      const pc = peerConnectionsRef.current[fromSocketId];
      if (pc && candidate) {
        try { await pc.addIceCandidate(new RTCIceCandidate(candidate)); } catch {}
      }
    };

    const onPeerLeft = ({ socketId }) => {
      const pc = peerConnectionsRef.current[socketId];
      if (pc) { pc.close(); delete peerConnectionsRef.current[socketId]; }
      removePeer(socketId);
    };

    socket.on('room:participants',      onParticipants);
    socket.on('peer:joined',            onPeerJoined);
    socket.on('webrtc:offer',           onOffer);
    socket.on('webrtc:answer',          onAnswer);
    socket.on('webrtc:ice-candidate',   onIceCandidate);
    socket.on('peer:left',              onPeerLeft);

    return () => {
      socket.off('room:participants',    onParticipants);
      socket.off('peer:joined',          onPeerJoined);
      socket.off('webrtc:offer',         onOffer);
      socket.off('webrtc:answer',        onAnswer);
      socket.off('webrtc:ice-candidate', onIceCandidate);
      socket.off('peer:left',            onPeerLeft);

      Object.values(peerConnectionsRef.current).forEach((pc) => pc.close());
      peerConnectionsRef.current = {};
      clearPeers();
    };
  }, [socket, roomId, createPeerConnection, removePeer, clearPeers]);

  const replaceTrack = useCallback((newStream) => {
    Object.values(peerConnectionsRef.current).forEach((pc) => {
      const senders = pc.getSenders();
      newStream.getTracks().forEach((newTrack) => {
        const sender = senders.find((s) => s.track?.kind === newTrack.kind);
        if (sender) sender.replaceTrack(newTrack);
      });
    });
  }, []);

  return { peerConnectionsRef, replaceTrack };
};