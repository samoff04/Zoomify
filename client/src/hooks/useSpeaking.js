import { useEffect, useState } from 'react';

const POLL_MS = 100;
const START_LEVEL = 0.02;
const STOP_LEVEL = 0.012;
const HOLD_MS = 400;

export function useSpeaking(stream) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!track || !AudioCtx) return undefined;

    const ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(new MediaStream([track]));
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);

    const samples = new Uint8Array(analyser.fftSize);
    let active = false;
    let lastLoud = 0;

    const timer = setInterval(() => {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      analyser.getByteTimeDomainData(samples);

      let sum = 0;
      for (const value of samples) {
        const centered = (value - 128) / 128;
        sum += centered * centered;
      }
      const rms = Math.sqrt(sum / samples.length);

      const now = performance.now();
      if (rms > (active ? STOP_LEVEL : START_LEVEL)) lastLoud = now;

      const next = now - lastLoud < HOLD_MS;
      if (next !== active) {
        active = next;
        setSpeaking(next);
      }
    }, POLL_MS);

    return () => {
      clearInterval(timer);
      source.disconnect();
      ctx.close().catch(() => {});
      setSpeaking(false);
    };
  }, [stream]);

  return speaking;
}
