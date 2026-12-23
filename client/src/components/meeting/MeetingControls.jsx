import React from 'react';
import { motion } from 'framer-motion';
import {
  Mic, MicOff, Video, VideoOff, Monitor, MonitorOff, MessageSquare, Smile,
  Sparkles, PhoneOff, Hand, Users, BarChart3, Captions,
} from 'lucide-react';

function ControlBtn({ onClick, active, off, danger, title, pressed, children }) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={pressed}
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

function Badge({ count }) {
  if (!count) return null;
  return (
    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-ember-500 text-white text-[10px] font-semibold flex items-center justify-center pointer-events-none">
      {count > 9 ? '9+' : count}
    </span>
  );
}

const Divider = () => <div className="w-px h-6 bg-white/10 mx-1" />;

export default function MeetingControls({
  audioEnabled, videoEnabled, screenSharing, handRaised, captionsOn,
  onToggleAudio, onToggleVideo, onToggleScreen, onToggleHand, onToggleCaptions,
  onOpenChat, onOpenReactions, onOpenNotes, onOpenPeople, onOpenPolls, onLeave,
  panel, unreadCount = 0, handCount = 0, waitingCount = 0,
}) {
  return (
    <div className="relative flex items-center justify-center">
      <div className="flex items-center gap-1.5 p-2 rounded-full dark-glass shadow-dark max-w-full overflow-x-auto">
        <ControlBtn onClick={onToggleAudio} off={!audioEnabled} title={audioEnabled ? 'Mute mic' : 'Unmute mic'}>
          {audioEnabled ? <Mic size={18} /> : <MicOff size={18} />}
        </ControlBtn>

        <ControlBtn onClick={onToggleVideo} off={!videoEnabled} title={videoEnabled ? 'Stop video' : 'Start video'}>
          {videoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
        </ControlBtn>

        <ControlBtn onClick={onToggleScreen} active={screenSharing} title={screenSharing ? 'Stop sharing' : 'Share screen'}>
          {screenSharing ? <MonitorOff size={18} /> : <Monitor size={18} />}
        </ControlBtn>

        <Divider />

        <ControlBtn onClick={onToggleHand} active={handRaised} pressed={handRaised} title={handRaised ? 'Lower hand' : 'Raise hand'}>
          <Hand size={18} />
        </ControlBtn>

        <ControlBtn onClick={onToggleCaptions} active={captionsOn} pressed={captionsOn} title={captionsOn ? 'Turn off captions' : 'Turn on captions'}>
          <Captions size={18} />
        </ControlBtn>

        <ControlBtn onClick={onOpenReactions} title="Reactions">
          <Smile size={18} />
        </ControlBtn>

        <Divider />

        <div className="relative">
          <ControlBtn onClick={onOpenChat} active={panel === 'chat'} title="Chat">
            <MessageSquare size={18} />
          </ControlBtn>
          {panel !== 'chat' && <Badge count={unreadCount} />}
        </div>

        <div className="relative">
          <ControlBtn onClick={onOpenPeople} active={panel === 'people'} title="People">
            <Users size={18} />
          </ControlBtn>
          {panel !== 'people' && <Badge count={waitingCount || handCount} />}
        </div>

        <ControlBtn onClick={onOpenPolls} active={panel === 'polls'} title="Polls">
          <BarChart3 size={18} />
        </ControlBtn>

        <ControlBtn onClick={onOpenNotes} active={panel === 'notes'} title="Meeting notes">
          <Sparkles size={18} />
        </ControlBtn>

        <Divider />

        <ControlBtn onClick={onLeave} danger title="Leave meeting">
          <PhoneOff size={18} />
        </ControlBtn>
      </div>
    </div>
  );
}
