import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import {
  Copy, Users, Eye, EyeOff, LayoutGrid, PanelRight, SlidersHorizontal,
  Maximize, Minimize, Keyboard, Lock, Loader2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useMeetingStore } from '../store/meetingStore.js';
import { useMedia } from '../hooks/useMedia.js';
import { loadBackgroundPref, saveBackgroundPref, loadQualityPref, saveQualityPref } from '../utils/backgroundProcessor.js';
import { useWebRTC } from '../hooks/useWebRTC.js';
import { useAiNotes } from '../hooks/useAiNotes.js';
import { useSpeaking } from '../hooks/useSpeaking.js';
import { useCaptions, captionsSupported } from '../hooks/useCaptions.js';
import { getMeetingAPI } from '../api/meeting.api.js';
import VideoTile from '../components/ui/VideoTile.jsx';
import Stage from '../components/meeting/Stage.jsx';
import MeetingControls from '../components/meeting/MeetingControls.jsx';
import ChatPanel from '../components/meeting/ChatPanel.jsx';
import AiNotesPanel from '../components/meeting/AiNotesPanel.jsx';
import ParticipantsPanel from '../components/meeting/ParticipantsPanel.jsx';
import PollsPanel from '../components/meeting/PollsPanel.jsx';
import CaptionsOverlay from '../components/meeting/CaptionsOverlay.jsx';
import DeviceSettings from '../components/meeting/DeviceSettings.jsx';
import ShortcutsModal from '../components/meeting/ShortcutsModal.jsx';
import ReactionBurst, { ReactionPicker } from '../components/meeting/ReactionBurst.jsx';
import { LogoMark } from '../components/ui/Logo.jsx';
import toast from 'react-hot-toast';

const topBtn = 'flex items-center justify-center w-9 h-9 rounded-full bg-white/[0.07] hover:bg-white/[0.14] text-paper-50 transition-all';

export default function MeetingPage() {
  const { roomId }   = useParams();
  const navigate     = useNavigate();
  const location     = useLocation();
  const { user, loading: authLoading } = useAuth();
  const { socket }   = useSocket();

  const guestName = location.state?.guestName;
  const lobby     = location.state?.devices;
  const userName  = user?.name || guestName || 'Guest';
  const canJoin   = !authLoading && (!!user || !!guestName);

  const peers           = useMeetingStore((s) => s.peers);
  const speakingPeers   = useMeetingStore((s) => s.speakingPeers);
  const focusMode       = useMeetingStore((s) => s.focusMode);
  const toggleFocusMode = useMeetingStore((s) => s.toggleFocusMode);
  const layout          = useMeetingStore((s) => s.layout);
  const setLayout       = useMeetingStore((s) => s.setLayout);
  const pinnedId        = useMeetingStore((s) => s.pinnedId);
  const setPinned       = useMeetingStore((s) => s.setPinned);
  const handRaised      = useMeetingStore((s) => s.handRaised);
  const setHandRaised   = useMeetingStore((s) => s.setHandRaised);
  const isHost          = useMeetingStore((s) => s.isHost);
  const locked          = useMeetingStore((s) => s.locked);
  const waitingList     = useMeetingStore((s) => s.waitingList);
  const activeSpeaker   = useMeetingStore((s) => s.activeSpeaker);
  const reset           = useMeetingStore((s) => s.reset);

  const {
    localStream, screenStream, screenSharing,
    audioEnabled: localAudio, videoEnabled: localVideo,
    startMedia, toggleAudio: mediaToggleAudio, toggleVideo: mediaToggleVideo,
    getCameraTrack, switchDevice, startScreenShare, stopScreenShare, stopMedia,
    background, setBackground, setCaptureQuality,
  } = useMedia();

  const { replaceTrack, setVideoQuality } = useWebRTC(socket, localStream, roomId);
  const network = useMeetingStore((s) => s.network);
  const [quality, setQuality] = useState(loadQualityPref);

  const [meetingInfo, setMeetingInfo]     = useState(null);
  const [mediaReady, setMediaReady]       = useState(false);
  const [joined, setJoined]               = useState(false);
  const [waiting, setWaiting]             = useState(false);
  const [panel, setPanel]                 = useState(null);
  const [showReactions, setShowReactions] = useState(false);
  const [showDevices, setShowDevices]     = useState(false);
  const [showHelp, setShowHelp]           = useState(false);
  const [captionsOn, setCaptionsOn]       = useState(false);
  const [sinkId, setSinkId]               = useState('');
  const [fullscreen, setFullscreen]       = useState(false);
  const [unread, setUnread]               = useState(0);
  const [elapsed, setElapsed]             = useState(0);

  const panelRef    = useRef(null);
  const stateRef    = useRef({});
  const leavingRef  = useRef(false);
  const peerList    = Object.values(peers);

  useEffect(() => {
    panelRef.current = panel;
    stateRef.current = { audio: localAudio, video: localVideo, userName, captionPref: !!user?.preferences?.captions };
  });

  const { aiNotes, generating, generateNotes, actionItems, addActionItem } =
    useAiNotes(socket, roomId, peerList, { title: meetingInfo?.title, selfName: userName, signedIn: !!user });

  const localSpeaking = useSpeaking(localStream);

  useCaptions({ active: captionsOn && localAudio && joined, socket, roomId, userName });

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
      const prefs = user?.preferences || {};
      await startMedia(
        lobby
          ? { audioDeviceId: lobby.audioDeviceId, videoDeviceId: lobby.videoDeviceId, audio: lobby.audio, video: lobby.video }
          : { audio: !prefs.joinMuted, video: !prefs.joinCameraOff }
      );
      const bgPref = loadBackgroundPref();
      if (bgPref.id !== 'none') await setBackground(bgPref.id, bgPref.image || '');
      await setCaptureQuality(loadQualityPref());
      setVideoQuality(loadQualityPref());
      if (!cancelled) setMediaReady(true);
    })();

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canJoin, roomId, startMedia, exitTo, setBackground, setCaptureQuality, setVideoQuality]);

  useEffect(() => {
    if (!socket || !mediaReady) return undefined;

    const join = () => {
      const { audio, video, userName: name } = stateRef.current;
      socket.emit('room:join', { roomId, userName: name, audio, video });
    };
    const onParticipants = () => {
      setJoined(true);
      setWaiting(false);
      if (stateRef.current.captionPref && captionsSupported) setCaptionsOn(true);
    };
    const onWaiting = () => setWaiting(true);
    const onError = ({ message }) => exitTo(message, true);

    socket.on('room:participants', onParticipants);
    socket.on('room:waiting', onWaiting);
    socket.on('room:error', onError);
    socket.on('connect', join);
    if (socket.connected) join();

    return () => {
      socket.off('room:participants', onParticipants);
      socket.off('room:waiting', onWaiting);
      socket.off('room:error', onError);
      socket.off('connect', join);
      socket.emit('room:leave');
    };
  }, [socket, mediaReady, roomId, exitTo]);

  const forceLeave = useCallback((message) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    stopMedia();
    useMeetingStore.getState().reset();
    toast(message);
    navigate(user ? '/dashboard' : '/', { replace: true });
  }, [navigate, stopMedia, user]);

  useEffect(() => {
    if (!socket) return undefined;
    const store = () => useMeetingStore.getState();

    const onMessage = (msg) => {
      store().addMessage(msg);
      if (panelRef.current !== 'chat' && msg.senderId !== socket.id) setUnread((n) => n + 1);
    };
    const onMediaToggle = ({ socketId, audio, video }) => store().updatePeer(socketId, { audio, video });
    const onScreen = ({ socketId, sharing }) => store().updatePeer(socketId, { screen: sharing });
    const onSpeaking = ({ socketId, speaking }) => store().setSpeaking(socketId, speaking);
    const onReaction = (reaction) => store().addReaction(reaction);
    const onNotesUpdated = ({ notes }) => store().setAiNotes(notes);
    const onJoined = ({ userName: name }) => toast(`${name} joined`, { icon: '👋' });
    const onLeft = ({ userName: name }) => { if (name) toast(`${name} left`); };
    const onRoomState = (state) => store().setRoomState(state);
    const onWaitingList = (list) => {
      const before = store().waitingList.length;
      store().setWaitingList(list);
      if (list.length > before) toast(`${list[list.length - 1].userName} is waiting to join`, { icon: '🚪' });
    };
    const onHand = ({ socketId, userName: name, raised }) => {
      store().updatePeer(socketId, { hand: raised });
      if (raised) toast(`${name} raised a hand`, { icon: '✋' });
    };
    const onPoll = (poll) => {
      const known = store().polls.some((p) => p.id === poll.id);
      store().upsertPoll(poll);
      if (!known) toast('New poll from the host', { icon: '📊' });
    };
    const onAirtime = (list) => store().setAirtime(list);
    const onCaption = (line) => store().addCaption(line);
    const onMuteRequest = ({ by }) => {
      const { audio } = stateRef.current;
      if (audio) {
        toast(`${by} asked everyone to mute`, { icon: '🔇' });
        document.dispatchEvent(new CustomEvent('zoomify:force-mute'));
      }
    };
    const onRemoved = () => forceLeave('The host removed you from the meeting');
    const onEnded = ({ by }) => forceLeave(`${by} ended the meeting for everyone`);

    const bindings = {
      'chat:message': onMessage,
      'peer:media-toggle': onMediaToggle,
      'peer:screen': onScreen,
      'peer:speaking': onSpeaking,
      'reaction:received': onReaction,
      'notes:updated': onNotesUpdated,
      'peer:joined': onJoined,
      'peer:left': onLeft,
      'room:state': onRoomState,
      'waiting:list': onWaitingList,
      'peer:hand': onHand,
      'poll:updated': onPoll,
      'airtime:update': onAirtime,
      'caption:received': onCaption,
      'host:mute-request': onMuteRequest,
      'room:removed': onRemoved,
      'room:ended': onEnded,
    };
    Object.entries(bindings).forEach(([event, fn]) => socket.on(event, fn));
    return () => Object.entries(bindings).forEach(([event, fn]) => socket.off(event, fn));
  }, [socket, forceLeave]);

  useEffect(() => {
    if (!joined) return;
    socket?.emit(localSpeaking ? 'speaking:start' : 'speaking:stop', { roomId });
    if (localSpeaking) useMeetingStore.getState().setActiveSpeaker('local');
  }, [localSpeaking, joined, socket, roomId]);

  useEffect(() => () => { useMeetingStore.getState().reset(); }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const handleToggleAudio = useCallback(() => {
    const next = mediaToggleAudio();
    if (next !== null) socket?.emit('media:toggle', { roomId, audio: next, video: stateRef.current.video });
  }, [mediaToggleAudio, socket, roomId]);

  const handleToggleVideo = useCallback(() => {
    const next = mediaToggleVideo();
    if (next !== null) socket?.emit('media:toggle', { roomId, audio: stateRef.current.audio, video: next });
  }, [mediaToggleVideo, socket, roomId]);

  useEffect(() => {
    const onForceMute = () => {
      if (stateRef.current.audio) handleToggleAudio();
    };
    document.addEventListener('zoomify:force-mute', onForceMute);
    return () => document.removeEventListener('zoomify:force-mute', onForceMute);
  }, [handleToggleAudio]);

  const handleToggleHand = useCallback(() => {
    const next = !useMeetingStore.getState().handRaised;
    setHandRaised(next);
    socket?.emit('hand:toggle', { roomId, raised: next });
  }, [setHandRaised, socket, roomId]);

  const handleToggleCaptions = useCallback(() => {
    if (!captionsSupported) {
      toast.error('Live captions need Chrome or Edge');
      return;
    }
    setCaptionsOn((p) => !p);
  }, []);

  const handleScreenShare = async () => {
    if (screenSharing) {
      stopScreenShare();
      await replaceTrack('video', getCameraTrack());
      socket?.emit('screen:toggle', { roomId, sharing: false });
      return;
    }
    const stream = await startScreenShare(async () => {
      await replaceTrack('video', getCameraTrack());
      socket?.emit('screen:toggle', { roomId, sharing: false });
    });
    if (stream) {
      await replaceTrack('video', stream.getVideoTracks()[0]);
      socket?.emit('screen:toggle', { roomId, sharing: true });
    }
  };

  const handleSwitchDevice = async (kind, deviceId) => {
    const track = await switchDevice(kind, deviceId);
    if (!track) return;
    if (kind === 'audio') await replaceTrack('audio', track);
    else if (!screenSharing) await replaceTrack('video', track);
  };

  const handleBackground = async (b) => {
    const track = await setBackground(b.id, b.image || '');
    if (!track) return;
    saveBackgroundPref({ id: b.id, image: b.image || '' });
    if (!screenSharing) await replaceTrack('video', track);
  };

  const handleQuality = async (id) => {
    setQuality(id);
    saveQualityPref(id);
    await setCaptureQuality(id);
    setVideoQuality(id);
  };

  const openPanel = useCallback((name) => {
    setPanel((current) => {
      const next = current === name ? null : name;
      if (next === 'chat') setUnread(0);
      return next;
    });
  }, []);

  const handlePin = (id) => {
    setPinned(id);
    if (useMeetingStore.getState().layout === 'grid') setLayout('speaker');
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

  const handleEndForAll = () => {
    if (!window.confirm('End this meeting for everyone?')) return;
    socket?.emit('host:end', { roomId });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/join/${roomId}`);
      toast.success('Meeting link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  };

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
      const key = e.key.toLowerCase();
      const actions = {
        m: handleToggleAudio,
        v: handleToggleVideo,
        h: handleToggleHand,
        c: () => openPanel('chat'),
        p: () => openPanel('people'),
        n: () => openPanel('notes'),
        k: handleToggleCaptions,
        l: () => setLayout(useMeetingStore.getState().layout === 'grid' ? 'speaker' : 'grid'),
        f: toggleFullscreen,
        '?': () => setShowHelp((p) => !p),
      };
      if (actions[key]) {
        e.preventDefault();
        actions[key]();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleToggleAudio, handleToggleVideo, handleToggleHand, handleToggleCaptions, openPanel, setLayout, toggleFullscreen]);

  const anyoneSpeaking = localSpeaking || speakingPeers.size > 0;
  const totalTiles = peerList.length + 1;
  const handCount = peerList.filter((p) => p.hand).length + (handRaised ? 1 : 0);

  if (authLoading) {
    return <div data-theme="light" className="h-screen bg-ink-950" />;
  }

  if (!user && !guestName) {
    return <Navigate to={`/join/${roomId}`} replace />;
  }

  const sharer = peerList.find((p) => p.screen);
  const candidates = ['local', ...peerList.map((p) => p.socketId)];
  const mainId =
    (pinnedId && candidates.includes(pinnedId) && pinnedId) ||
    (screenSharing && 'local') ||
    sharer?.socketId ||
    (activeSpeaker && candidates.includes(activeSpeaker) && activeSpeaker) ||
    peerList[0]?.socketId ||
    'local';

  const tiles = [
    {
      id: 'local',
      node: (
        <VideoTile
          stream={screenSharing ? screenStream : localStream}
          userName={userName}
          avatar={user?.avatar}
          muted
          isLocal
          presenting={screenSharing}
          audioEnabled={localAudio}
          videoEnabled={screenSharing || localVideo}
          speaking={localSpeaking}
          hand={handRaised}
          pinned={pinnedId === 'local'}
          onPin={() => handlePin('local')}
          size={totalTiles === 1 ? 'large' : 'normal'}
        />
      ),
    },
    ...peerList.map((peer) => ({
      id: peer.socketId,
      node: (
        <div
          className={`h-full ${focusMode && anyoneSpeaking && !speakingPeers.has(peer.socketId)
            ? 'filter blur-sm opacity-40 hover:blur-none hover:opacity-100'
            : ''} transition-all duration-300`}
        >
          <VideoTile
            stream={peer.stream}
            userName={peer.userName}
            avatar={peer.avatar}
            audioEnabled={peer.audio !== false}
            videoEnabled={peer.video !== false || !!peer.screen}
            presenting={!!peer.screen}
            speaking={speakingPeers.has(peer.socketId)}
            hand={!!peer.hand}
            pinned={pinnedId === peer.socketId}
            onPin={() => handlePin(peer.socketId)}
            sinkId={sinkId}
            size={totalTiles === 2 ? 'large' : 'normal'}
          />
        </div>
      ),
    })),
  ];

  return (
    <div data-theme="light" className="h-screen bg-ink-950 flex flex-col overflow-hidden relative">
      <div className="absolute inset-0 dot-grid-dark opacity-70 [mask-image:radial-gradient(70%_60%_at_50%_40%,#000,transparent)] pointer-events-none" />

      <div className="px-5 h-16 flex items-center justify-between z-20 flex-shrink-0 relative gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <LogoMark className="w-8 h-8 flex-shrink-0" tone="light" />
          <div className="min-w-0">
            <p className="text-paper-50 font-medium text-sm truncate leading-tight flex items-center gap-2">
              {meetingInfo?.title || 'Zoomify Meeting'}
              {locked && <Lock size={12} className="text-ember-300 flex-shrink-0" aria-label="Meeting locked" />}
            </p>
            <p className="font-mono text-[11px] text-paper-50/45 leading-tight mt-0.5">{roomId}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-paper-50 text-xs font-mono bg-white/[0.07] px-3.5 py-2 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-ember-400 animate-pulse-soft" />
            {formatTime(elapsed)}
          </div>
          {totalTiles > 1 && (
            <div className="hidden sm:flex items-center gap-1.5 text-xs bg-white/[0.07] px-3 py-2 rounded-full"
              title={`Connection: ${network}`} aria-label={`Connection quality ${network}`}>
              <span className="flex items-end gap-[2px] h-3">
                {[1, 2, 3].map((i) => {
                  const lit = network === 'good' ? 3 : network === 'fair' ? 2 : 1;
                  const color = network === 'good' ? 'bg-moss-400' : network === 'fair' ? 'bg-amber-400' : 'bg-ember-500';
                  return <span key={i} className={`w-[3px] rounded-sm ${i <= lit ? color : 'bg-white/20'}`} style={{ height: `${i * 4}px` }} />;
                })}
              </span>
              <span className="text-paper-50/80 capitalize">{network}</span>
            </div>
          )}
          <div className="hidden sm:flex items-center gap-1.5 text-paper-50/80 text-xs bg-white/[0.07] px-3.5 py-2 rounded-full">
            <Users size={13} />
            <span>{totalTiles}</span>
          </div>
          <button onClick={() => setLayout(layout === 'grid' ? 'speaker' : 'grid')} className={topBtn}
            title={layout === 'grid' ? 'Speaker view' : 'Grid view'} aria-label={layout === 'grid' ? 'Switch to speaker view' : 'Switch to grid view'}>
            {layout === 'grid' ? <PanelRight size={15} /> : <LayoutGrid size={15} />}
          </button>
          <button onClick={toggleFocusMode} className={`${topBtn} ${focusMode ? '!bg-paper-50 !text-ink-900' : ''}`}
            title="Focus mode" aria-label="Focus mode" aria-pressed={focusMode}>
            {focusMode ? <Eye size={15} /> : <EyeOff size={15} />}
          </button>
          <div className="relative">
            <button onClick={() => setShowDevices((p) => !p)} className={`${topBtn} ${showDevices ? '!bg-paper-50 !text-ink-900' : ''}`}
              title="Audio and video settings" aria-label="Audio and video settings">
              <SlidersHorizontal size={15} />
            </button>
            <AnimatePresence>
              {showDevices && (
                <DeviceSettings
                  localStream={localStream}
                  sinkId={sinkId}
                  onSwitch={handleSwitchDevice}
                  onSinkChange={setSinkId}
                  background={background}
                  onBackground={handleBackground}
                  quality={quality}
                  onQuality={handleQuality}
                />
              )}
            </AnimatePresence>
          </div>
          <button onClick={toggleFullscreen} className={`${topBtn} hidden sm:flex`} title="Fullscreen" aria-label="Toggle fullscreen">
            {fullscreen ? <Minimize size={15} /> : <Maximize size={15} />}
          </button>
          <button onClick={() => setShowHelp(true)} className={`${topBtn} hidden md:flex`} title="Keyboard shortcuts" aria-label="Keyboard shortcuts">
            <Keyboard size={15} />
          </button>
          <button onClick={copyLink}
            className="flex items-center gap-1.5 bg-white/[0.07] hover:bg-white/[0.14] text-paper-50
                       text-xs px-3.5 py-2 rounded-full transition-all">
            <Copy size={13} /> Copy link
          </button>
          {isHost && joined && (
            <button onClick={handleEndForAll}
              className="text-xs px-3.5 py-2 rounded-full border border-ember-500/50 text-ember-300 hover:bg-ember-500/15 transition-all">
              End for all
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        <div className="flex-1 px-4 pb-2 overflow-y-auto transition-all duration-500">
          {waiting && !joined ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-sm">
                <Loader2 size={28} className="text-ember-400 animate-spin mx-auto mb-6" />
                <h2 className="font-display text-4xl text-paper-50 mb-3">Waiting for the host</h2>
                <p className="text-paper-50/60 text-sm mb-8">You will join as soon as the host lets you in.</p>
                <button onClick={handleLeave} className="btn-ghost !text-paper-50 !border-white/25">Cancel</button>
              </div>
            </div>
          ) : (
            <Stage tiles={tiles} layout={layout} mainId={mainId} />
          )}
        </div>

        <AnimatePresence mode="wait">
          {panel === 'chat' && (
            <div key="chat" className="flex-shrink-0 pr-4 pb-2">
              <ChatPanel socket={socket} roomId={roomId} onClose={() => openPanel('chat')} />
            </div>
          )}
          {panel === 'people' && (
            <div key="people" className="flex-shrink-0 pr-4 pb-2">
              <ParticipantsPanel
                socket={socket}
                roomId={roomId}
                self={{ name: userName, avatar: user?.avatar, audio: localAudio, video: localVideo, speaking: localSpeaking }}
                onClose={() => openPanel('people')}
              />
            </div>
          )}
          {panel === 'polls' && (
            <div key="polls" className="flex-shrink-0 pr-4 pb-2">
              <PollsPanel socket={socket} roomId={roomId} onClose={() => openPanel('polls')} />
            </div>
          )}
          {panel === 'notes' && (
            <div key="notes" className="flex-shrink-0 pr-4 pb-2">
              <AiNotesPanel
                notes={aiNotes}
                generating={generating}
                onGenerate={generateNotes}
                onClose={() => openPanel('notes')}
                actionItems={actionItems}
                onAddAction={addActionItem}
                signedIn={!!user}
              />
            </div>
          )}
        </AnimatePresence>
      </div>

      <ReactionBurst />
      {captionsOn && <CaptionsOverlay />}

      <div className="px-6 py-4 flex-shrink-0 relative z-20">
        <div className="relative">
          <MeetingControls
            audioEnabled={localAudio}
            videoEnabled={localVideo}
            screenSharing={screenSharing}
            handRaised={handRaised}
            captionsOn={captionsOn}
            onToggleAudio={handleToggleAudio}
            onToggleVideo={handleToggleVideo}
            onToggleScreen={handleScreenShare}
            onToggleHand={handleToggleHand}
            onToggleCaptions={handleToggleCaptions}
            onOpenChat={() => openPanel('chat')}
            onOpenPeople={() => openPanel('people')}
            onOpenPolls={() => openPanel('polls')}
            onOpenNotes={() => openPanel('notes')}
            onOpenReactions={() => setShowReactions((p) => !p)}
            onLeave={handleLeave}
            panel={panel}
            unreadCount={unread}
            handCount={isHost ? handCount : 0}
            waitingCount={isHost ? waitingList.length : 0}
          />

          <AnimatePresence>
            {showReactions && (
              <ReactionPicker socket={socket} roomId={roomId} onClose={() => setShowReactions(false)} />
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {showHelp && <ShortcutsModal onClose={() => setShowHelp(false)} />}
      </AnimatePresence>
    </div>
  );
}
