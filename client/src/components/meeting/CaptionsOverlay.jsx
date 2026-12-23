import React, { useEffect } from 'react';
import { useMeetingStore } from '../../store/meetingStore.js';

export default function CaptionsOverlay() {
  const lines = useMeetingStore((s) => s.captionLines);
  const prune = useMeetingStore((s) => s.pruneCaptions);

  useEffect(() => {
    const t = setInterval(prune, 1000);
    return () => clearInterval(t);
  }, [prune]);

  const visible = Object.values(lines).sort((a, b) => a.at - b.at).slice(-2);
  if (!visible.length) return null;

  return (
    <div
      className="absolute left-1/2 -translate-x-1/2 bottom-[6.5rem] z-30 w-full max-w-2xl px-4 pointer-events-none"
      aria-live="polite"
      aria-label="Live captions"
    >
      <div className="space-y-2">
        {visible.map((l) => (
          <div key={l.socketId} className="mx-auto w-fit max-w-full bg-black/80 backdrop-blur-md rounded-2xl px-4 py-2.5 text-center">
            <span className="text-ember-300 text-xs font-medium mr-2">{l.userName}</span>
            <span className={`text-sm ${l.final ? 'text-white' : 'text-white/75'}`}>{l.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
