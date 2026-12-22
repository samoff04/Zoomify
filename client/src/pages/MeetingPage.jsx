import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { Copy, Users, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useMeetingStore } from '../store/meetingStore.js';
import { useMedia } from '../hooks/useMedia.js';
import { useWebRTC } from '../hooks/useWebRTC.js';
import { useAiNotes } from '../hooks/useAiNotes.js';
import { useSpeaking } from '../hooks/useSpeaking.js';
import { getMeetingAPI } from '../api/meeting.api.js';
import VideoTile from '../components/ui/VideoTile.jsx';
import MeetingControls from '../components/meeting/MeetingControls.jsx';
import ChatPanel from '../components/meeting/ChatPanel.jsx';
import AiNotesPanel from '../components/meeting/AiNotesPanel.jsx';
import ReactionBurst, { ReactionPicker } from '../components/meeting/ReactionBurst.jsx';
import { LogoMark } from '../components/ui/Logo.jsx';
import toast from 'react-hot-toast';

export default function MeetingPage() {
  const { roomId }   = useParams();
  const navigate     = useNavigate();
  const location     = useLocation();
  const { user, loading: authLoading } = useAuth();
  const { socket }   = useSocket();

  const guestName = location.state?.guestName;
  const userName  = user?.name || guestName || 'Guest';
  const canJoin   = !authLoading && (!!user || !!guestName);

  const { peers, speakingPeers, focusMode, toggleFocusMode, reset } = useMeetingStore();

  const {
    localStream, screenStream, screenSharing,
    audioEnabled: localAudio, videoEnabled: localVideo,
    startMedia, toggleAudio: mediaToggleAudio, toggleVideo: mediaToggleVideo,
    getCameraTrack, startScreenShare, stopScreenShare, stopMedia,
  } = useMedia();

  const { replaceVideoTrack } = useWebRTC(socket, localStream, roomId);

  const [meetingInfo, setMeetingInfo]     = useState(null);
  const [mediaReady, setMediaReady]       = useState(false);
  const [joined, setJoined]               = useState(false);
  const [showChat, setShowChat]           = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [unread, setUnread]               = useState(0);
  const [elapsed, setElapsed]             = useState(0);

  const chatOpenRef = useRef(false);
  const stateRef    = useRef({});
  const leavingRef  = useRef(false);
  const peerList    = Object.values(peers);

  useEffect(() => {
    stateRef.current = { audio: localAudio, video: localVideo, userName };
  });

  const { aiNotes, generating, showNotes: notesVisible,
          setShowNotes: setNotesVisible, generateNotes } =
    useAiNotes(socket, roomId, peerList, { title: meetingInfo?.title, selfName: userName });

  const localSpeaking = useSpeaking(localStream);

  useEffect(() => {
    if (!joined) return undefined;
    const t = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(t);
  }, [joined]);

  const formatTime = (s) => {
    const h = Math.floor(s / 3600);
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return h ? `${h}:${m}:${sec}` : `${m}:${sec}`;
  };

  const exitTo = useCallback((message, isError = false) => {
    if (message) (isError ? toast.error : toast)(message);
    navigate(user ? '/dashboard' : '/', { replace: true });
  }, [navigate, user]);

  useEffect(() => {
    if (!canJoin) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const { data } = await getMeetingAPI(roomId);
        if (cancelled) return;
        if (data.meeting.status === 'ended') {
          exitTo('This meeting has already ended', true);
          return;
        }
        setMeetingInfo(data.meeting);
      } catch (err) {
        if (cancelled) return;
        if (err.response?.status === 404) {
          exitTo('Meeting not found', true);
          return;
        }
      }
      await startMedia();
      if (!cancelled) setMediaReady(true);
    })();

    return () => { cancelled = true; };
  }, [canJoin, roomId, startMedia, exitTo]);

  useEffect(() => {
    if (!socket || !mediaReady) return undefined;

    const join = () => {
      const { audio, video, userName: name } = stateRef.current;
      socket.emit('room:join', { roomId, userName: name, audio, video });
    };
    const onParticipants = () => setJoined(true);
    const onError = ({ message }) => exitTo(message, true);

    socket.on('room:participants', onParticipants);
    socket.on('room:error', onError);
    socket.on('connect', join);
    if (socket.connected) join();

    return () => {
      socket.off('room:participants', onParticipants);
      socket.off('room:error', onError);
      socket.off('connect', join);
      socket.emit('room:leave');
    };
  }, [socket, mediaReady, roomId, exitTo]);

  useEffect(() => {
    if (!socket) return undefined;

    const onMessage = (msg) => {
      useMeetingStore.getState().addMessage(msg);
      if (!chatOpenRef.current && msg.senderId !== socket.id) setUnread((n) => n + 1);
    };
    const onMediaToggle = ({ socketId, audio, video }) => {
      useMeetingStore.getState().updatePeer(socketId, { audio, video });
    };
    const onScreen = ({ socketId, sharing }) => {
      useMeetingStore.getState().updatePeer(socketId, { screen: sharing });
    };
    const onSpeaking = ({ socketId, speaking }) => {
      useMeetingStore.getState().setSpeaking(socketId, speaking);
    };
    const onReaction = (reaction) => useMeetingStore.getState().addReaction(reaction);
    const onNotesUpdated = ({ notes }) => useMeetingStore.getState().setAiNotes(notes);
    const onJoined = ({ userName: name }) => toast(`${name} joined`, { icon: '👋' });
    const onLeft = ({ userName: name }) => {
      if (name) toast(`${name} left`);
    };

    socket.on('chat:message',      onMessage);
    socket.on('peer:media-toggle', onMediaToggle);
    socket.on('peer:screen',       onScreen);
    socket.on('peer:speaking',     onSpeaking);
    socket.on('reaction:received', onReaction);
    socket.on('notes:updated',     onNotesUpdated);
    socket.on('peer:joined',       onJoined);
    socket.on('peer:left',         onLeft);

    return () => {
      socket.off('chat:message',      onMessage);
      socket.off('peer:media-toggle', onMediaToggle);
      socket.off('peer:screen',       onScreen);
      socket.off('peer:speaking',     onSpeaking);
      socket.off('reaction:received', onReaction);
      socket.off('notes:updated',     onNotesUpdated);
      socket.off('peer:joined',       onJoined);
      socket.off('peer:left',         onLeft);
    };
  }, [socket]);

  useEffect(() => {
    if (!joined) return;
    socket?.emit(localSpeaking ? 'speaking:start' : 'speaking:stop', { roomId });
  }, [localSpeaking, joined, socket, roomId]);

  useEffect(() => () => {
    useMeetingStore.getState().reset();
  }, []);

  const handleToggleAudio = () => {
    const next = mediaToggleAudio();
    if (next !== null) socket?.emit('media:toggle', { roomId, audio: next, video: localVideo });
  };

  const handleToggleVideo = () => {
    const next = mediaToggleVideo();
    if (next !== null) socket?.emit('media:toggle', { roomId, audio: localAudio, video: next });
  };

  const handleScreenShare = async () => {
    if (screenSharing) {
      stopScreenShare();
      await replaceVideoTrack(getCameraTrack());
      socket?.emit('screen:toggle', { roomId, sharing: false });
      return;
    }
    const stream = await startScreenShare(async () => {
      await replaceVideoTrack(getCameraTrack());
      socket?.emit('screen:toggle', { roomId, sharing: false });
    });
    if (stream) {
      await replaceVideoTrack(stream.getVideoTracks()[0]);
      socket?.emit('screen:toggle', { roomId, sharing: true });
    }
  };

  const handleFocusMode = () => {
    toggleFocusMode();
    socket?.emit('focus:toggle', { roomId, enabled: !focusMode });
  };

  const handleToggleChat = () => {
    const next = !showChat;
    chatOpenRef.current = next;
    setShowChat(next);
    if (next) {
      setUnread(0);
      setNotesVisible(false);
    }
  };

  const handleToggleNotes = () => {
    setNotesVisible((p) => !p);
    chatOpenRef.current = false;
    setShowChat(false);
  };

  const handleLeave = () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    socket?.emit('room:leave');
    stopMedia();
    reset();
    toast.success('You left the meeting');
    navigate(user ? '/dashboard' : '/', { replace: true });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${roomId}`);
      toast.success('Meeting link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  };

  const anyoneSpeaking = localSpeaking || speakingPeers.size > 0;

  if (authLoading) {
    return <div className="h-screen bg-ink-950" />;
  }

  if (!user && !guestName) {
    return <Navigate to={`/join/${roomId}`} replace />;
  }

  const totalTiles = peerList.length + 1;
  const gridCols   = totalTiles === 1 ? 'grid-cols-1'
    : totalTiles === 2 ? 'grid-cols-2'
    : totalTiles <= 4  ? 'grid-cols-2'
    : 'grid-cols-3';

  return (
    <div className="h-screen bg-ink-950 flex flex-col overflow-hidden relative">
      <div className="absolute inset-0 dot-grid-dark opacity-70 [mask-image:radial-gradient(70%_60%_at_50%_40%,#000,transparent)] pointer-events-none" />

      <div className="px-5 h-16 flex items-center justify-between z-20 flex-shrink-0 relative">
        <div className="flex items-center gap-4 min-w-0">
          <LogoMark className="w-8 h-8 flex-shrink-0" tone="light" />
          <div className="min-w-0">
            <p className="text-paper-50 font-medium text-sm truncate leading-tight">
              {meetingInfo?.title || 'Zoomify Meeting'}
            </p>
            <p className="font-mono text-[11px] text-paper-50/45 leading-tight mt-0.5">{roomId}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-paper-50 text-xs font-mono bg-white/[0.07] px-3.5 py-2 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-ember-400 animate-pulse-soft" />
            {formatTime(elapsed)}
          </div>
          <div className="flex items-center gap-1.5 text-paper-50/80 text-xs bg-white/[0.07] px-3.5 py-2 rounded-full">
            <Users size={13} />
            <span>{totalTiles}</span>
          </div>
          {focusMode && (
            <div className="flex items-center gap-1.5 text-ink-900 text-xs font-medium bg-paper-50 px-3.5 py-2 rounded-full">
              <Eye size={13} /> Focus
            </div>
          )}
          <button onClick={copyLink}
            className="flex items-center gap-1.5 bg-white/[0.07] hover:bg-white/[0.14] text-paper-50
                       text-xs px-3.5 py-2 rounded-full transition-all">
            <Copy size={13} /> Copy link
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative">

        <div className={`flex-1 px-4 pb-2 overflow-y-auto transition-all duration-500`}>
          <div className={`grid ${gridCols} gap-3 h-full auto-rows-fr`}>

            <VideoTile
              stream={screenSharing ? screenStream : localStream}
              userName={userName}
              muted
              isLocal
              presenting={screenSharing}
              audioEnabled={localAudio}
              videoEnabled={screenSharing || localVideo}
              speaking={localSpeaking}
              size={totalTiles === 1 ? 'large' : 'normal'}
            />

            <AnimatePresence>
              {peerList.map((peer) => (
                <div
                  key={peer.socketId}
                  className={focusMode && anyoneSpeaking && !speakingPeers.has(peer.socketId)
                    ? 'filter blur-sm opacity-40 hover:blur-none hover:opacity-100 transition-all duration-300'
                    : 'transition-all duration-300'}
                >
                  <VideoTile
                    stream={peer.stream}
                    userName={peer.userName}
                    audioEnabled={peer.audio !== false}
                    videoEnabled={peer.video !== false || !!peer.screen}
                    presenting={!!peer.screen}
                    speaking={speakingPeers.has(peer.socketId)}
                    size={totalTiles === 2 ? 'large' : 'normal'}
                  />
                </div>
              ))}
            </AnimatePresence>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {showChat && (
            <div className="flex-shrink-0 pr-4 pb-2">
              <ChatPanel socket={socket} roomId={roomId} onClose={handleToggleChat} />
            </div>
          )}
          {notesVisible && (
            <div className="flex-shrink-0 pr-4 pb-2">
              <AiNotesPanel
                notes={aiNotes} generating={generating}
                onGenerate={generateNotes}
                onClose={() => setNotesVisible(false)}
              />
            </div>
          )}
        </AnimatePresence>
      </div>

      <ReactionBurst />

      <div className="px-6 py-4 flex-shrink-0 relative z-20">
        <div className="relative">
          <MeetingControls
            audioEnabled={localAudio}
            videoEnabled={localVideo}
            screenSharing={screenSharing}
            focusMode={focusMode}
            onToggleAudio={handleToggleAudio}
            onToggleVideo={handleToggleVideo}
            onToggleScreen={handleScreenShare}
            onToggleFocus={handleFocusMode}
            onOpenChat={handleToggleChat}
            onOpenReactions={() => setShowReactions((p) => !p)}
            onOpenNotes={handleToggleNotes}
            onLeave={handleLeave}
            chatOpen={showChat}
            notesOpen={notesVisible}
            unreadCount={unread}
          />

          <AnimatePresence>
            {showReactions && (
              <ReactionPicker socket={socket} roomId={roomId} onClose={() => setShowReactions(false)} />
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
