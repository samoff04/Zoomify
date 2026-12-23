import { useCallback, useEffect, useRef, useState } from 'react';

const stop = (stream) => stream?.getTracks().forEach((t) => t.stop());

export function useDevicePreview({ initialAudio = true, initialVideo = true } = {}) {
  const [stream, setStream] = useState(null);
  const [devices, setDevices] = useState({ audioinput: [], videoinput: [], audiooutput: [] });
  const [audioDeviceId, setAudioDeviceId] = useState('');
  const [videoDeviceId, setVideoDeviceId] = useState('');
  const [audioOn, setAudioOn] = useState(initialAudio);
  const [videoOn, setVideoOn] = useState(initialVideo);
  const [status, setStatus] = useState('loading');
  const [level, setLevel] = useState(0);
  const streamRef = useRef(null);
  const aliveRef = useRef(true);
  const audioOnRef = useRef(initialAudio);
  const videoOnRef = useRef(initialVideo);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const list = await navigator.mediaDevices.enumerateDevices();
    setDevices({
      audioinput: list.filter((d) => d.kind === 'audioinput'),
      videoinput: list.filter((d) => d.kind === 'videoinput'),
      audiooutput: list.filter((d) => d.kind === 'audiooutput'),
    });
  }, []);

  const acquire = useCallback(async (audioId, videoId) => {
    await null;
    stop(streamRef.current);
    streamRef.current = null;
    setStream(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported');
      return;
    }

    const attempts = [
      {
        audio: audioId ? { deviceId: { ideal: audioId } } : true,
        video: videoId ? { deviceId: { ideal: videoId } } : true,
      },
      { audio: true, video: false },
      { audio: false, video: true },
    ];

    let result = null;
    for (const constraints of attempts) {
      try {
        result = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch { /* try the next fallback */ }
    }

    if (!aliveRef.current) {
      stop(result);
      return;
    }
    if (!result) {
      setStatus('blocked');
      return;
    }

    streamRef.current = result;
    result.getAudioTracks().forEach((t) => { t.enabled = audioOnRef.current; });
    result.getVideoTracks().forEach((t) => { t.enabled = videoOnRef.current; });
    setStream(result);
    setStatus(result.getVideoTracks().length ? 'ready' : 'audio-only');
    setAudioDeviceId(result.getAudioTracks()[0]?.getSettings().deviceId || '');
    setVideoDeviceId(result.getVideoTracks()[0]?.getSettings().deviceId || '');
    refreshDevices();
  }, [refreshDevices]);

  useEffect(() => {
    aliveRef.current = true;
    queueMicrotask(() => acquire('', ''));
    return () => {
      aliveRef.current = false;
      stop(streamRef.current);
      streamRef.current = null;
    };
  }, [acquire]);

  useEffect(() => {
    audioOnRef.current = audioOn;
    streamRef.current?.getAudioTracks().forEach((t) => { t.enabled = audioOn; });
  }, [audioOn]);

  useEffect(() => {
    videoOnRef.current = videoOn;
    streamRef.current?.getVideoTracks().forEach((t) => { t.enabled = videoOn; });
  }, [videoOn]);

  useEffect(() => {
    const track = stream?.getAudioTracks()[0];
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!track || !AudioCtx) return undefined;
    const ctx = new AudioCtx();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    ctx.createMediaStreamSource(new MediaStream([track])).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      setLevel(Math.min(1, Math.sqrt(sum / data.length) * 6));
    }, 90);
    return () => {
      clearInterval(timer);
      ctx.close().catch(() => {});
    };
  }, [stream]);

  const selectDevice = useCallback((kind, id) => {
    if (kind === 'audio') {
      setAudioDeviceId(id);
      acquire(id, videoDeviceId);
    } else {
      setVideoDeviceId(id);
      acquire(audioDeviceId, id);
    }
  }, [acquire, audioDeviceId, videoDeviceId]);

  const release = useCallback(() => {
    stop(streamRef.current);
    streamRef.current = null;
  }, []);

  const hasAudio = !!stream?.getAudioTracks().length;
  const hasVideo = !!stream?.getVideoTracks().length;

  return {
    stream, devices, status, level,
    audioDeviceId, videoDeviceId, audioOn, videoOn,
    hasAudio, hasVideo,
    setAudioOn, setVideoOn, selectDevice, release,
  };
}
