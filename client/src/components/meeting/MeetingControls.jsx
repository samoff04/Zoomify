import React from 'react';
import { motion } from 'framer-motion';
import {
  Mic, MicOff, Video, VideoOff, Monitor, MonitorOff,
  MessageSquare, Smile, Sparkles, PhoneOff, Eye, EyeOff,
} from 'lucide-react';

function ControlBtn({ onClick, active, off, danger, title, children }) {
  return (
  <motion.button
    whileHover={{ y: -2 }}
    whileTap={{ scale: 0.92 }}
    onClick={onClick}
    title={title}
    aria-label={title}
    className={`control-btn
      ${danger
        ? 'bg-ember-500 hover:bg-ember-600 text-white w-16'
        : off
          ? 'bg-ember-500/15 hover:bg-ember-500/25 text-ember-300'
          : active
            ? 'bg-paper-50 text-ink-900'
            : 'bg-white/[0.07] hover:bg-white/[0.14] text-paper-50'
      }`}
  >
    {children}
  </motion.button>
);
}

export default function MeetingControls({
  audioEnabled, videoEnabled, screenSharing, focusMode,
  onToggleAudio, onToggleVideo, onToggleScreen, onToggleFocus,
  onOpenChat, onOpenReactions, onOpenNotes, onLeave,
  chatOpen, notesOpen, unreadCount = 0,
}) {
  return (
    <div className="relative flex items-center justify-center">
      <div className="flex items-center gap-1.5 p-2 rounded-full dark-glass shadow-dark">
        <ControlBtn onClick={onToggleAudio} off={!audioEnabled} title={audioEnabled ? 'Mute mic' : 'Unmute mic'}>
          {audioEnabled ? <Mic size={18} /> : <MicOff size={18} />}
        </ControlBtn>

        <ControlBtn onClick={onToggleVideo} off={!videoEnabled} title={videoEnabled ? 'Stop video' : 'Start video'}>
          {videoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
        </ControlBtn>

        <ControlBtn onClick={onToggleScreen} active={screenSharing} title={screenSharing ? "Stop sharing" : "Share screen"}>
          {screenSharing ? <MonitorOff size={18} /> : <Monitor size={18} />}
        </ControlBtn>

        <ControlBtn onClick={onToggleFocus} active={focusMode} title="Focus mode">
          {focusMode ? <Eye size={18} /> : <EyeOff size={18} />}
        </ControlBtn>

        <div className="w-px h-6 bg-white/10 mx-1.5" />

        <div className="relative">
          <ControlBtn onClick={onOpenChat} active={chatOpen} title="Chat">
            <MessageSquare size={18} />
          </ControlBtn>
          {unreadCount > 0 && !chatOpen && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-ember-500 text-white text-[10px] font-semibold flex items-center justify-center pointer-events-none">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </div>

        <div className="relative">
          <ControlBtn onClick={onOpenReactions} title="Reactions">
            <Smile size={18} />
          </ControlBtn>
        </div>

        <ControlBtn onClick={onOpenNotes} active={notesOpen} title="Meeting notes">
          <Sparkles size={18} />
        </ControlBtn>

        <div className="w-px h-6 bg-white/10 mx-1.5" />

        <ControlBtn onClick={onLeave} danger title="Leave meeting">
          <PhoneOff size={18} />
        </ControlBtn>
      </div>
    </div>
  );
}
