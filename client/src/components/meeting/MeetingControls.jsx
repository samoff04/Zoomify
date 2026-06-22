import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, MicOff, Video, VideoOff, Monitor, MonitorOff,
  MessageSquare, Smile, Sparkles, PhoneOff, Eye, EyeOff, Users,
} from 'lucide-react';

export default function MeetingControls({
  audioEnabled, videoEnabled, screenSharing, focusMode,
  onToggleAudio, onToggleVideo, onToggleScreen, onToggleFocus,
  onOpenChat, onOpenReactions, onOpenNotes, onLeave,
  chatOpen, notesOpen, participantCount,
}) {
  const [showReactions, setShowReactions] = useState(false);

  const ControlBtn = ({ onClick, active, danger, title, children }) => (
    <motion.button
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      title={title}
      className={`control-btn
        ${danger
          ? 'bg-red-600 hover:bg-red-500 text-white'
          : active
            ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/30'
            : 'bg-dark-500 hover:bg-dark-400 text-white/80 hover:text-white border border-white/8'
        }`}
    >
      {children}
    </motion.button>
  );

  return (
    <div className="relative flex items-center justify-center gap-3">
      <ControlBtn onClick={onToggleAudio} active={!audioEnabled} title={audioEnabled ? 'Mute mic' : 'Unmute mic'}>
        {audioEnabled ? <Mic size={20} /> : <MicOff size={20} className="text-red-400" />}
      </ControlBtn>

      <ControlBtn onClick={onToggleVideo} active={!videoEnabled} title={videoEnabled ? 'Stop video' : 'Start video'}>
        {videoEnabled ? <Video size={20} /> : <VideoOff size={20} className="text-red-400" />}
      </ControlBtn>

      <ControlBtn onClick={onToggleScreen} active={screenSharing} title="Share screen">
        {screenSharing ? <MonitorOff size={20} /> : <Monitor size={20} />}
      </ControlBtn>

      <ControlBtn onClick={onToggleFocus} active={focusMode} title="Focus mode">
        {focusMode ? <Eye size={20} /> : <EyeOff size={20} />}
      </ControlBtn>

      <div className="w-px h-8 bg-white/10 mx-1" />

      <ControlBtn onClick={onOpenChat} active={chatOpen} title="Chat">
        <MessageSquare size={20} />
      </ControlBtn>

      <div className="relative">
        <ControlBtn onClick={() => { setShowReactions((p) => !p); onOpenReactions?.(); }} title="Reactions">
          <Smile size={20} />
        </ControlBtn>
      </div>

      <ControlBtn onClick={onOpenNotes} active={notesOpen} title="AI Notes">
        <Sparkles size={20} />
      </ControlBtn>

      <div className="w-px h-8 bg-white/10 mx-1" />

      <ControlBtn onClick={onLeave} danger title="Leave meeting">
        <PhoneOff size={20} />
      </ControlBtn>
    </div>
  );
}