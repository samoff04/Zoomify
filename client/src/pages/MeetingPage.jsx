import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Copy, Users, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useMeetingStore } from '../store/meetingStore.js';
import { useMedia } from '../hooks/useMedia.js';
import { useWebRTC } from '../hooks/useWebRTC.js';
import { useAiNotes } from '../hooks/useAiNotes.js';
import { getMeetingAPI, endMeetingAPI } from '../api/meeting.api.js';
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
  const { user }     = useAuth();
  const { socket }   = useSocket();

  const {
    peers, updatePeer, setSpeaking, speakingPeers,
    audioEnabled, videoEnabled, screenSharing, focusMode,
    toggleAudio, toggleVideo, toggleFocusMode, reset,
  } = useMeetingStore();

  const {
    localStream, localVideoRef, startMedia,
    toggleAudio: mediaToggleAudio,
    toggleVideo: mediaToggleVideo,
    startScreenShare, stopScreenShare, stopMedia,
    audioEnabled: localAudio, videoEnabled: localVideo,
  } = useMedia();

  const { replaceTrack } = useWebRTC(socket, localStream, roomId);

  const [meetingInfo, setMeetingInfo]     = useState(null);
  const [joined, setJoined]               = useState(false);
  const [showChat, setShowChat]           = useState(false);
  const [showNotes, setShowNotes]         = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [elapsed, setElapsed]             = useState(0);

  const userName = user?.name || location.state?.guestName || 'Guest';
  const userId   = user?._id || null;
  const peerList = Object.values(peers);

  const { aiNotes, setAiNotes, generating, showNotes: notesVisible,
          setShowNotes: setNotesVisible, generateNotes } = useAiNotes(socket, roomId, peerList);

  useEffect(() => {
    if (!joined) return;
    const t = setInterval(() => setElapsed((p) => p + 1), 1000);
    return () => clearInterval(t);
  }, [joined]);

  const formatTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  useEffect(() => {
    let cancelled = false;

    const setup = async () => {
      const stream = await startMedia();
      if (cancelled || !stream) return;

      getMeetingAPI(roomId)
        .then(({ data }) => setMeetingInfo(data.meeting))
        .catch(() => toast.error('Meeting not found'));

      if (socket) {
        socket.emit('room:join', { roomId, userName, userId });
        setJoined(true);
        toast.success('Joined meeting!');
      }
    };

    setup();

    return () => {
      cancelled = true;
    };
  }, [socket]);  

  useEffect(() => {
    if (!socket) return;

    const onMediaToggle = ({ socketId, audio, video }) => {
      updatePeer(socketId, { audio, video });
    };
    const onSpeaking = ({ socketId, speaking }) => setSpeaking(socketId, speaking);
    const onReaction = (reaction) => useMeetingStore.getState().addReaction(reaction);
    const onNotesUpdated = ({ notes }) => setAiNotes(notes);

    socket.on('peer:media-toggle',  onMediaToggle);
    socket.on('peer:speaking',      onSpeaking);
    socket.on('reaction:received',  onReaction);
    socket.on('notes:updated',      onNotesUpdated);

    return () => {
      socket.off('peer:media-toggle',  onMediaToggle);
      socket.off('peer:speaking',      onSpeaking);
      socket.off('reaction:received',  onReaction);
      socket.off('notes:updated',      onNotesUpdated);
    };
  }, [socket, updatePeer, setSpeaking, setAiNotes]);

  const handleToggleAudio = () => {
    mediaToggleAudio();
    socket?.emit('media:toggle', { roomId, audio: !localAudio, video: localVideo });
  };

  const handleToggleVideo = () => {
    mediaToggleVideo();
    socket?.emit('media:toggle', { roomId, audio: localAudio, video: !localVideo });
  };

  const handleScreenShare = async () => {
    if (screenSharing) {
      stopScreenShare();
      if (localStream) replaceTrack(localStream);
    } else {
      const screen = await startScreenShare();
      if (screen) replaceTrack(screen);
    }
    useMeetingStore.getState().toggleFocusMode();
  };

  const handleFocusMode = () => {
    toggleFocusMode();
    socket?.emit('focus:toggle', { roomId, enabled: !focusMode });
  };

  const handleLeave = async () => {
    stopMedia();
    try {
      if (meetingInfo?.host?._id === userId) {
        await endMeetingAPI(roomId);
      }
    } catch {}
    reset();
    navigate('/dashboard');
    toast.success('Left meeting');
  };

  const copyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/join/${roomId}`);
    toast.success('Meeting link copied!');
  };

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
              stream={localStream}
              userName={userName}
              muted
              isLocal
              audioEnabled={localAudio}
              videoEnabled={localVideo}
              speaking={false}
              size={totalTiles === 1 ? 'large' : 'normal'}
            />

            <AnimatePresence>
              {peerList.map((peer) => (
                <div
                  key={peer.socketId}
                  className={`${focusMode ? 'filter blur-sm opacity-40 hover:blur-none hover:opacity-100 transition-all duration-300' : ''}`}
                >
                  <VideoTile
                    stream={peer.stream}
                    userName={peer.userName}
                    audioEnabled={peer.audio !== false}
                    videoEnabled={peer.video !== false}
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
              <ChatPanel socket={socket} roomId={roomId} userName={userName} onClose={() => setShowChat(false)} />
            </div>
          )}
          {notesVisible && (
            <div className="flex-shrink-0 pr-4 pb-2">
              <AiNotesPanel
                notes={aiNotes} generating={generating}
                onGenerate={generateNotes}
                onClose={() => setNotesVisible(false)}
                onUpdate={setAiNotes}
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
            onOpenChat={() => { setShowChat((p) => !p); setNotesVisible(false); }}
            onOpenReactions={() => setShowReactions((p) => !p)}
            onOpenNotes={() => { setNotesVisible((p) => !p); setShowChat(false); }}
            onLeave={handleLeave}
            chatOpen={showChat}
            notesOpen={notesVisible}
            participantCount={totalTiles}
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
