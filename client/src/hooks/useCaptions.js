import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import { useMeetingStore } from '../store/meetingStore.js';

const Recognition = typeof window !== 'undefined'
  ? window.SpeechRecognition || window.webkitSpeechRecognition
  : null;

export const captionsSupported = !!Recognition;

export function useCaptions({ active, socket, roomId, userName }) {
  const lastInterimRef = useRef(0);

  useEffect(() => {
    if (!active || !Recognition || !socket) return undefined;

    const rec = new Recognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || 'en-US';

    let running = true;
    let restartTimer = null;

    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0].transcript.trim();
        if (!text) continue;
        const final = result.isFinal;
        const now = Date.now();
        if (!final && now - lastInterimRef.current < 350) continue;
        lastInterimRef.current = now;
        socket.emit('caption:send', { roomId, text, final });
        useMeetingStore.getState().addCaption({ socketId: socket.id, userName, text, final });
      }
    };

    rec.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        running = false;
        toast.error('Captions need microphone permission');
      }
    };

    rec.onend = () => {
      if (!running) return;
      restartTimer = setTimeout(() => {
        try { rec.start(); } catch { /* already started */ }
      }, 250);
    };

    try { rec.start(); } catch { /* already started */ }

    return () => {
      running = false;
      clearTimeout(restartTimer);
      rec.onend = null;
      try { rec.stop(); } catch { /* not running */ }
    };
  }, [active, socket, roomId, userName]);
}
