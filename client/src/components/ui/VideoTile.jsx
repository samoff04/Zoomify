import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MicOff, VideoOff, Play, MonitorUp, Hand, Pin, PinOff } from 'lucide-react';

export default function VideoTile({
  stream, userName, avatar = '', muted = false, audioEnabled = true, videoEnabled = true,
  speaking = false, isLocal = false, presenting = false, size = 'normal',
  hand = false, pinned = false, onPin, sinkId = '',
}) {
  const videoRef = useRef(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream) return;
    video.srcObject = stream;
    setBlocked(false);
    const attempt = video.play();
    if (attempt?.catch) attempt.catch(() => setBlocked(true));
  }, [stream]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && sinkId && typeof video.setSinkId === 'function') {
      video.setSinkId(sinkId).catch(() => {});
    }
  }, [sinkId]);

  const resume = () => {
    videoRef.current?.play().then(() => setBlocked(false)).catch(() => {});
  };

  const initials = userName
    ? userName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  const showVideo = stream && videoEnabled;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className={`group relative bg-ink-800 rounded-[22px] overflow-hidden flex items-center justify-center h-full w-full
        ${speaking ? 'speaking-ring' : 'ring-1 ring-white/[0.06]'}
        ${size === 'large' ? 'min-h-[240px]' : 'min-h-[160px]'}
        transition-shadow duration-300`}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted || isLocal}
        className={`w-full h-full ${presenting ? 'object-contain bg-ink-950' : 'object-cover'} ${showVideo ? '' : 'hidden'} ${isLocal && !presenting ? '-scale-x-100' : ''}`}
      />

      {!showVideo && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-ink-700 to-ink-900">
          <div className="absolute inset-0 dot-grid-dark opacity-60" />
          {avatar ? (
            <img src={avatar} alt="" className="relative w-24 h-24 rounded-full object-cover ring-2 ring-white/15" draggable={false} />
          ) : (
            <div className="relative w-20 h-20 rounded-full bg-paper-200 text-ink-900 flex items-center justify-center font-display text-3xl">
              {initials}
            </div>
          )}
        </div>
      )}

      {blocked && showVideo && (
        <button onClick={resume} className="absolute inset-0 flex items-center justify-center bg-ink-950/60 text-paper-50 text-sm gap-2">
          <Play size={18} /> Tap to play
        </button>
      )}

      {hand && (
        <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 bg-paper-50 text-ink-900 text-[11px] font-medium rounded-full px-2.5 py-1 shadow-lift" title="Hand raised">
          <Hand size={12} className="text-ember-500" /> Hand raised
        </span>
      )}

      {onPin && (
        <button
          onClick={onPin}
          aria-label={pinned ? 'Unpin' : 'Pin to main view'}
          title={pinned ? 'Unpin' : 'Pin to main view'}
          className={`absolute ${hand ? 'top-12' : 'top-3'} right-3 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition-opacity
                      ${pinned ? 'bg-ember-500 text-white opacity-100' : 'bg-ink-950/60 text-paper-50 opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}`}
        >
          {pinned ? <PinOff size={14} /> : <Pin size={14} />}
        </button>
      )}

      {presenting && (
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 bg-ember-500 text-white text-[11px] font-medium rounded-full px-2.5 py-1">
          <MonitorUp size={12} /> Presenting
        </span>
      )}

      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent px-4 pt-10 pb-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 min-w-0 bg-ink-950/60 backdrop-blur-md rounded-full pl-2.5 pr-3 py-1">
            <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${speaking ? 'bg-ember-400 animate-pulse-soft' : 'bg-white/35'}`} />
            <span className="text-paper-50 text-[12px] font-medium truncate">
              {userName}{isLocal && <span className="text-paper-50/50 font-normal"> · You</span>}
            </span>
          </span>
          <div className="flex gap-1 flex-shrink-0">
            {!audioEnabled && (
              <span className="w-7 h-7 rounded-full bg-ember-500 flex items-center justify-center">
                <MicOff size={13} className="text-white" />
              </span>
            )}
            {!videoEnabled && (
              <span className="w-7 h-7 rounded-full bg-ink-950/70 backdrop-blur-md flex items-center justify-center">
                <VideoOff size={13} className="text-paper-50/80" />
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
