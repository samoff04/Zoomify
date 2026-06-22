import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { MicOff, VideoOff } from 'lucide-react';

export default function VideoTile({ stream, userName, muted = false, audioEnabled = true, videoEnabled = true, speaking = false, isLocal = false, size = 'normal' }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const initials = userName
    ? userName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={`relative bg-dark-700 rounded-2xl overflow-hidden flex items-center justify-center
        ${speaking ? 'ring-2 ring-brand-500 shadow-lg shadow-brand-500/30' : 'ring-1 ring-white/5'}
        ${size === 'large' ? 'min-h-[240px]' : 'min-h-[160px]'}
        transition-shadow duration-300`}
    >
      {stream && videoEnabled ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={muted || isLocal}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="flex flex-col items-center gap-2">
          <div className="w-16 h-16 avatar text-2xl">{initials}</div>
        </div>
      )}

      {/* Overlay */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
        <div className="flex items-center justify-between">
          <span className="text-white text-sm font-medium truncate">
            {userName} {isLocal && <span className="text-white/50">(You)</span>}
          </span>
          <div className="flex gap-1">
            {!audioEnabled && <MicOff size={14} className="text-red-400" />}
            {!videoEnabled && <VideoOff size={14} className="text-red-400" />}
          </div>
        </div>
      </div>

      {speaking && (
        <div className="absolute inset-0 rounded-2xl pointer-events-none"
          style={{ boxShadow: 'inset 0 0 0 2px rgba(99,102,241,0.8)' }} />
      )}
    </motion.div>
  );
}